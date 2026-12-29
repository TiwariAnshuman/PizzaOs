import mongoose from "mongoose";

import MenuItem from "../models/MenuItem.js";
import MenuCategory from "../models/MenuCategory.js";
import Restaurant from "../models/Restaurant.js";

const createError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const parsePage = (value) => {
  if (value === undefined || value === null || value === "") return 1;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw createError("page must be a positive integer");
  }
  return parsed;
};

const parseLimit = (value) => {
  if (value === undefined || value === null || value === "") return 12;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 100) {
    throw createError("limit must be an integer between 1 and 100");
  }
  return parsed;
};

const parseSortOrder = (value) => {
  if (value === undefined || value === null || value === "") return -1;
  if (value === "asc") return 1;
  if (value === "desc") return -1;
  throw createError("sortOrder must be asc or desc");
};

export const resolvePublicRestaurant = async (restaurantSlug) => {
  if (restaurantSlug) {
    const restaurant = await Restaurant.findOne({
      slug: String(restaurantSlug).trim().toLowerCase(),
      isActive: true,
    }).select("name slug");

    if (!restaurant) {
      throw createError("Restaurant not found", 404);
    }

    return restaurant;
  }

  const restaurants = await Restaurant.find({ isActive: true })
    .select("name slug")
    .limit(2);

  if (restaurants.length === 1) return restaurants[0];

  if (restaurants.length === 0) {
    throw createError("No active restaurant found", 404);
  }

  throw createError(
    "Restaurant context is required. Provide restaurantSlug.",
    400
  );
};

export const getPublicMenu = async (query = {}) => {
  const restaurant = await resolvePublicRestaurant(query.restaurantSlug);

  const page = parsePage(query.page);
  const limit = parseLimit(query.limit);
  const sortOrder = parseSortOrder(query.sortOrder);

  const filter = {
    restaurantId: restaurant._id,
    isActive: true,
    isAvailable: true,
  };

  if (query.category) {
    const categoryValue = String(query.category).trim();

    if (mongoose.Types.ObjectId.isValid(categoryValue)) {
      const category = await MenuCategory.findOne({
        _id: categoryValue,
        restaurantId: restaurant._id,
        isActive: true,
      }).select("_id");

      if (!category) {
        throw createError("Category not found", 404);
      }

      filter.categoryId = category._id;
    } else {
      const category = await MenuCategory.findOne({
        restaurantId: restaurant._id,
        name: categoryValue,
        isActive: true,
      }).select("_id");

      if (!category) {
        throw createError("Category not found", 404);
      }

      filter.categoryId = category._id;
    }
  }

  if (query.search && String(query.search).trim()) {
    const escapedSearch = String(query.search)
      .trim()
      .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const searchRegex = new RegExp(escapedSearch, "i");

    filter.$or = [{ name: searchRegex }, { description: searchRegex }];
  }

  const allowedSortFields = ["name", "price", "createdAt"];
  const sortField = allowedSortFields.includes(query.sortBy)
    ? query.sortBy
    : "createdAt";
  const sort = { [sortField]: sortOrder, _id: -1 };

  const skip = (page - 1) * limit;

  const [items, total, categories] = await Promise.all([
    MenuItem.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .select(
        "name description imageUrl price currency foodType preparationTime isAvailable categoryId"
      )
      .populate("categoryId", "name")
      .lean(),
    MenuItem.countDocuments(filter),
    MenuCategory.find({ restaurantId: restaurant._id, isActive: true })
      .sort({ displayOrder: 1, name: 1 })
      .select("name description displayOrder")
      .lean(),
  ]);

  return {
    restaurant: {
      _id: restaurant._id,
      name: restaurant.name,
      slug: restaurant.slug,
    },
    categories,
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

export const getPublicMenuItem = async (restaurantSlug, itemId) => {
  const restaurant = await resolvePublicRestaurant(restaurantSlug);

  if (!mongoose.Types.ObjectId.isValid(itemId)) {
    throw createError("Invalid menu item ID", 400);
  }

  const item = await MenuItem.findOne({
    _id: itemId,
    restaurantId: restaurant._id,
    isActive: true,
  })
    .populate("categoryId", "name")
    .lean();

  if (!item) {
    throw createError("Menu item not found", 404);
  }

  return {
    restaurant: {
      _id: restaurant._id,
      name: restaurant.name,
      slug: restaurant.slug,
    },
    item,
  };
};