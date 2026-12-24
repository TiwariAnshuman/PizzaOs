import mongoose from "mongoose";

import MenuItem from "../models/MenuItem.js";
import MenuCategory from "../models/MenuCategory.js";

const createError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const validateObjectId = (id, label = "ID") => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw createError(`Invalid ${label}`, 400);
  }
};

const validateUrl = (url) => {
  if (!url) return null;

  try {
    const parsed = new URL(url);

    if (!["http:", "https:"].includes(parsed.protocol)) {
      throw createError("Image URL must use HTTP or HTTPS protocol");
    }

    return url.trim();
  } catch {
    throw createError("Invalid image URL format");
  }
};

const validateCategory = async (restaurantId, categoryId, isUpdate = false) => {
  validateObjectId(categoryId, "category ID");

  const category = await MenuCategory.findOne({
    _id: categoryId,
    restaurantId,
  });

  if (!category) {
    throw createError("Category not found", 404);
  }

  // For new assignments, category must be active.
  // For updates that change categoryId, category must be active.
  // For updates that keep the same categoryId, allow even if
  // the category was subsequently deactivated (existing items
  // should not be blocked by a later category deactivation).
  if (!isUpdate && !category.isActive) {
    throw createError("Cannot assign an inactive category", 400);
  }

  return category;
};

const getItemDocument = async (restaurantId, itemId) => {
  validateObjectId(itemId, "menu item ID");

  const item = await MenuItem.findOne({
    _id: itemId,
    restaurantId,
  });

  if (!item) {
    throw createError("Menu item not found", 404);
  }

  return item;
};

// LIST MENU ITEMS
export const listMenuItems = async (restaurantId, query = {}) => {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);

  const limit = Math.min(
    100,
    Math.max(1, Number.parseInt(query.limit, 10) || 10)
  );

  const filter = { restaurantId };

  // Search by name.
  if (query.search?.trim()) {
    const escapedSearch = query.search
      .trim()
      .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    const searchRegex = new RegExp(escapedSearch, "i");
    filter.name = searchRegex;
  }

  // Filter by category.
  if (query.categoryId) {
    validateObjectId(query.categoryId, "category ID");
    filter.categoryId = query.categoryId;
  }

  // Filter by food type.
  if (query.foodType && ["VEG", "NON_VEG", "EGG"].includes(query.foodType)) {
    filter.foodType = query.foodType;
  }

  // Filter by availability.
  if (query.availability === "available") {
    filter.isAvailable = true;
  } else if (query.availability === "unavailable") {
    filter.isAvailable = false;
  }

  // Filter by active status.
  if (query.status === "active") {
    filter.isActive = true;
  } else if (query.status === "inactive") {
    filter.isActive = false;
  }

  // Sorting.
  const allowedSortFields = ["name", "price", "createdAt", "displayOrder"];
  const sortField = allowedSortFields.includes(query.sortBy)
    ? query.sortBy
    : "createdAt";

  const sortOrder = query.sortOrder === "asc" ? 1 : -1;
  const sort = { [sortField]: sortOrder };

  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    MenuItem.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .populate("categoryId", "name isActive")
      .lean(),

    MenuItem.countDocuments(filter),
  ]);

  return {
    items,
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

// GET SINGLE MENU ITEM
export const getMenuItemById = async (restaurantId, itemId) => {
  const item = await MenuItem.findOne({
    _id: itemId,
    restaurantId,
  }).populate("categoryId", "name isActive");

  if (!item) {
    throw createError("Menu item not found", 404);
  }

  return item.toObject ? item.toObject() : { ...item };
};

// CREATE MENU ITEM
export const createMenuItem = async (restaurantId, data = {}) => {
  const {
    name,
    description = "",
    categoryId,
    sku = null,
    imageUrl = null,
    price,
    foodType = "VEG",
    preparationTime = null,
    isActive = true,
    isAvailable = true,
  } = data;

  if (!name?.trim()) {
    throw createError("Item name is required");
  }

  const trimmedName = name.trim();

  if (trimmedName.length < 2 || trimmedName.length > 120) {
    throw createError(
      "Item name must contain between 2 and 120 characters"
    );
  }

  // Validate price.
  if (price === undefined || price === null) {
    throw createError("Price is required");
  }

  const parsedPrice = Number(price);

  if (
    Number.isNaN(parsedPrice) ||
    !Number.isFinite(parsedPrice) ||
    parsedPrice < 0
  ) {
    throw createError("Price must be a non-negative number");
  }

  // Validate food type.
  if (!["VEG", "NON_VEG", "EGG"].includes(foodType)) {
    throw createError("Invalid food type. Allowed: VEG, NON_VEG, EGG");
  }

  // Validate preparation time.
  let parsedPrepTime = null;

  if (preparationTime !== null && preparationTime !== undefined) {
    const prep = Number(preparationTime);

    if (
      Number.isNaN(prep) ||
      !Number.isInteger(prep) ||
      prep < 1
    ) {
      throw createError(
        "Preparation time must be a positive integer (minutes)"
      );
    }

    parsedPrepTime = prep;
  }

  // Validate image URL.
  const validatedImageUrl = validateUrl(imageUrl);

  // Validate category (must be active for new assignment).
  const category = await validateCategory(restaurantId, categoryId, false);

  // Normalize SKU.
  let normalizedSku = null;

  if (sku !== null && sku !== undefined && String(sku).trim() !== "") {
    normalizedSku = String(sku).trim().toUpperCase();

    if (normalizedSku.length > 50) {
      throw createError("SKU must not exceed 50 characters");
    }
  }

  // Check SKU uniqueness within restaurant.
  if (normalizedSku) {
    const existingSku = await MenuItem.findOne({
      restaurantId,
      sku: normalizedSku,
    });

    if (existingSku) {
      throw createError("A menu item with this SKU already exists", 409);
    }
  }

  // Validate booleans.
  if (typeof isActive !== "boolean") {
    throw createError("isActive must be true or false");
  }

  if (typeof isAvailable !== "boolean") {
    throw createError("isAvailable must be true or false");
  }

  const item = await MenuItem.create({
    restaurantId,
    categoryId: category._id,
    name: trimmedName,
    description: String(description ?? "").trim(),
    sku: normalizedSku,
    imageUrl: validatedImageUrl,
    price: parsedPrice,
    currency: "INR",
    foodType,
    preparationTime: parsedPrepTime,
    isActive,
    isAvailable,
  });

  return item.toObject ? item.toObject() : { ...item };
};

// UPDATE MENU ITEM
export const updateMenuItem = async (
  restaurantId,
  itemId,
  data = {}
) => {
  const item = await getItemDocument(restaurantId, itemId);

  const {
    name,
    description,
    categoryId,
    sku,
    imageUrl,
    price,
    foodType,
    preparationTime,
    isActive,
    isAvailable,
  } = data;

  // Update name.
  if (name !== undefined) {
    if (!name?.trim()) {
      throw createError("Item name cannot be empty");
    }

    const trimmedName = name.trim();

    if (trimmedName.length < 2 || trimmedName.length > 120) {
      throw createError(
        "Item name must contain between 2 and 120 characters"
      );
    }

    item.name = trimmedName;
  }

  // Update description.
  if (description !== undefined) {
    item.description = String(description ?? "").trim();
  }

  // Update category.
  if (categoryId !== undefined) {
    // Determine if categoryId is actually changing.
    const isChanging =
      categoryId.toString() !== item.categoryId.toString();

    if (isChanging) {
      // Validate new category (must be active for new assignment).
      const category = await validateCategory(
        restaurantId,
        categoryId,
        false
      );

      item.categoryId = category._id;
    } else {
      // Same category — validate it still exists and belongs to restaurant,
      // but don't reject if it's now inactive.
      await validateCategory(restaurantId, categoryId, true);
    }
  }

  // Update SKU.
  if (sku !== undefined) {
    if (sku === null || String(sku).trim() === "") {
      item.sku = null;
    } else {
      const normalizedSku = String(sku).trim().toUpperCase();

      if (normalizedSku.length > 50) {
        throw createError("SKU must not exceed 50 characters");
      }

      // Check uniqueness within restaurant (excluding current item).
      const existingSku = await MenuItem.findOne({
        restaurantId,
        sku: normalizedSku,
        _id: { $ne: itemId },
      });

      if (existingSku) {
        throw createError("A menu item with this SKU already exists", 409);
      }

      item.sku = normalizedSku;
    }
  }

  // Update image URL.
  if (imageUrl !== undefined) {
    if (imageUrl === null || String(imageUrl).trim() === "") {
      item.imageUrl = null;
    } else {
      item.imageUrl = validateUrl(imageUrl);
    }
  }

  // Update price.
  if (price !== undefined) {
    const parsedPrice = Number(price);

    if (
      Number.isNaN(parsedPrice) ||
      !Number.isFinite(parsedPrice) ||
      parsedPrice < 0
    ) {
      throw createError("Price must be a non-negative number");
    }

    item.price = parsedPrice;
  }

  // Update food type.
  if (foodType !== undefined) {
    if (!["VEG", "NON_VEG", "EGG"].includes(foodType)) {
      throw createError("Invalid food type. Allowed: VEG, NON_VEG, EGG");
    }

    item.foodType = foodType;
  }

  // Update preparation time.
  if (preparationTime !== undefined) {
    if (preparationTime === null || preparationTime === "") {
      item.preparationTime = null;
    } else {
      const prep = Number(preparationTime);

      if (
        Number.isNaN(prep) ||
        !Number.isInteger(prep) ||
        prep < 1
      ) {
        throw createError(
          "Preparation time must be a positive integer (minutes)"
        );
      }

      item.preparationTime = prep;
    }
  }

  // Update isActive.
  if (isActive !== undefined) {
    if (typeof isActive !== "boolean") {
      throw createError("isActive must be true or false");
    }

    item.isActive = isActive;
  }

  // Update isAvailable.
  if (isAvailable !== undefined) {
    if (typeof isAvailable !== "boolean") {
      throw createError("isAvailable must be true or false");
    }

    item.isAvailable = isAvailable;
  }

  await item.save();

  return item.toObject ? item.toObject() : { ...item };
};

// UPDATE AVAILABILITY
export const updateMenuItemAvailability = async (
  restaurantId,
  itemId,
  isAvailable
) => {
  if (typeof isAvailable !== "boolean") {
    throw createError("isAvailable must be true or false");
  }

  const item = await getItemDocument(restaurantId, itemId);

  item.isAvailable = isAvailable;
  await item.save();

  return item.toObject ? item.toObject() : { ...item };
};

// UPDATE STATUS
export const updateMenuItemStatus = async (
  restaurantId,
  itemId,
  isActive
) => {
  if (typeof isActive !== "boolean") {
    throw createError("isActive must be true or false");
  }

  const item = await getItemDocument(restaurantId, itemId);

  item.isActive = isActive;
  await item.save();

  return item.toObject ? item.toObject() : { ...item };
};
