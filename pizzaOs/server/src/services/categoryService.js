import mongoose from "mongoose";

import MenuCategory from "../models/MenuCategory.js";

// Create an error with an HTTP status code.
const createError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

// Validate MongoDB ObjectId.
const validateObjectId = (id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw createError("Invalid category ID", 400);
  }
};

// Get a single category document scoped to the restaurant.
const getCategoryDocument = async (restaurantId, categoryId) => {
  validateObjectId(categoryId);

  const category = await MenuCategory.findOne({
    _id: categoryId,
    restaurantId,
  });

  if (!category) {
    throw createError("Category not found", 404);
  }

  return category;
};

// LIST CATEGORIES
export const listCategories = async (restaurantId, query = {}) => {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);

  const limit = Math.min(
    100,
    Math.max(1, Number.parseInt(query.limit, 10) || 10)
  );

  const filter = { restaurantId };

  // Search by name or description.
  if (query.search?.trim()) {
    const escapedSearch = query.search
      .trim()
      .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    const searchRegex = new RegExp(escapedSearch, "i");

    filter.$or = [
      { name: searchRegex },
      { description: searchRegex },
    ];
  }

  // Filter by active status.
  if (query.status === "active") {
    filter.isActive = true;
  } else if (query.status === "inactive") {
    filter.isActive = false;
  }

  // Sorting.
  const sortField = ["name", "displayOrder", "createdAt"].includes(
    query.sortBy
  )
    ? query.sortBy
    : "displayOrder";

  const sortOrder = query.sortOrder === "desc" ? -1 : 1;
  const sort = { [sortField]: sortOrder };

  const skip = (page - 1) * limit;

  const [categories, total] = await Promise.all([
    MenuCategory.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),

    MenuCategory.countDocuments(filter),
  ]);

  return {
    categories,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page * limit < total,
      hasPrevPage: page > 1,
    },
  };
};

// GET SINGLE CATEGORY
export const getCategoryById = async (restaurantId, categoryId) => {
  const category = await getCategoryDocument(restaurantId, categoryId);

  return category.toObject ? category.toObject() : { ...category };
};

// CREATE CATEGORY
export const createCategory = async (restaurantId, data = {}) => {
  const { name, description = "", displayOrder = 0 } = data;

  if (!name?.trim()) {
    throw createError("Category name is required");
  }

  const trimmedName = name.trim();

  if (trimmedName.length < 2 || trimmedName.length > 100) {
    throw createError(
      "Category name must contain between 2 and 100 characters"
    );
  }

  // Check for duplicate name within the same restaurant.
  const existing = await MenuCategory.findOne({
    restaurantId,
    name: trimmedName,
  });

  if (existing) {
    throw createError(
      "A category with this name already exists",
      409
    );
  }

  const category = await MenuCategory.create({
    name: trimmedName,
    description: String(description ?? "").trim(),
    displayOrder: Number(displayOrder) || 0,
    restaurantId,
  });

  return category.toObject ? category.toObject() : { ...category };
};

// UPDATE CATEGORY
export const updateCategory = async (
  restaurantId,
  categoryId,
  data = {}
) => {
  const category = await getCategoryDocument(restaurantId, categoryId);

  const { name, description, displayOrder } = data;

  if (name !== undefined) {
    if (!name?.trim()) {
      throw createError("Category name cannot be empty");
    }

    const trimmedName = name.trim();

    if (trimmedName.length < 2 || trimmedName.length > 100) {
      throw createError(
        "Category name must contain between 2 and 100 characters"
      );
    }

    // Check for duplicate name within the same restaurant
    // (excluding the current category).
    const duplicate = await MenuCategory.findOne({
      restaurantId,
      name: trimmedName,
      _id: { $ne: categoryId },
    });

    if (duplicate) {
      throw createError(
        "A category with this name already exists",
        409
      );
    }

    category.name = trimmedName;
  }

  if (description !== undefined) {
    category.description = String(description ?? "").trim();
  }

  if (displayOrder !== undefined) {
    const parsed = Number(displayOrder);

    if (Number.isNaN(parsed) || parsed < 0) {
      throw createError("Display order must be a non-negative number");
    }

    category.displayOrder = parsed;
  }

  await category.save();

  return category.toObject ? category.toObject() : { ...category };
};

// UPDATE CATEGORY STATUS (activate/deactivate)
export const updateCategoryStatus = async (
  restaurantId,
  categoryId,
  isActive
) => {
  if (typeof isActive !== "boolean") {
    throw createError("isActive must be true or false");
  }

  const category = await getCategoryDocument(restaurantId, categoryId);

  category.isActive = isActive;
  await category.save();

  return category.toObject ? category.toObject() : { ...category };
};

// DELETE CATEGORY
export const deleteCategory = async (restaurantId, categoryId) => {
  const category = await getCategoryDocument(restaurantId, categoryId);

  // Guard against deleting categories that still contain menu items.
  // MenuItem model will be introduced in Phase 3.3.
  // For now, check if any MenuItem references this category.
  let MenuItem;

  try {
    MenuItem = (await import("../models/MenuItem.js")).default;
  } catch {
    // MenuItem model not available yet; proceed with deletion.
    MenuItem = null;
  }

  if (MenuItem) {
    const itemCount = await MenuItem.countDocuments({
      categoryId,
      restaurantId,
    });

    if (itemCount > 0) {
      throw createError(
        "Cannot delete a category that still contains menu items. Reassign or remove the items first.",
        409
      );
    }
  }

  await category.deleteOne();

  return { id: category._id };
};
