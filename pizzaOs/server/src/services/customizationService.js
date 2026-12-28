import mongoose from "mongoose";

import MenuItem from "../models/MenuItem.js";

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

const validateSelectionConfig = (selectionType, isRequired, minSelections, maxSelections) => {
  if (selectionType === "single") {
    if (maxSelections !== 1) {
      throw createError("Single-select groups must have maxSelections equal to 1");
    }
    if (minSelections > 1) {
      throw createError("Single-select groups cannot have minSelections greater than 1");
    }
  }

  if (selectionType === "multiple") {
    if (maxSelections < minSelections) {
      throw createError("maxSelections must be greater than or equal to minSelections");
    }
    if (maxSelections < 1) {
      throw createError("maxSelections must be at least 1");
    }
  }

  if (isRequired && minSelections < 1) {
    throw createError("Required groups must have minSelections of at least 1");
  }
};

const validateOptions = (options, selectionType, minSelections, maxSelections) => {
  if (!options || !Array.isArray(options) || options.length === 0) {
    throw createError("At least one option is required");
  }

  const optionNames = new Set();
  let defaultCount = 0;

  for (const option of options) {
    if (!option.name || !option.name.trim()) {
      throw createError("Option name is required");
    }

    if (option.name.trim().length > 100) {
      throw createError("Option name must not exceed 100 characters");
    }

    const trimmedName = option.name.trim();

    if (optionNames.has(trimmedName)) {
      throw createError(`Duplicate option name: "${trimmedName}"`);
    }

    optionNames.add(trimmedName);

    if (option.additionalPrice !== undefined && option.additionalPrice !== null) {
      const price = Number(option.additionalPrice);
      if (Number.isNaN(price) || !Number.isFinite(price) || price < 0) {
        throw createError("Additional price must be a non-negative number");
      }
    }

    if (option.isDefault) {
      defaultCount += 1;
    }
  }

  if (selectionType === "single" && defaultCount > 1) {
    throw createError("Single-select groups can have at most one default option");
  }

  if (selectionType === "multiple" && defaultCount > maxSelections) {
    throw createError("Default selections cannot exceed maxSelections");
  }
};

// Get menu item document scoped to restaurant.
const getMenuItemDocument = async (restaurantId, itemId) => {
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

// LIST CUSTOMIZATION GROUPS
export const listCustomizationGroups = async (restaurantId, itemId) => {
  const item = await getMenuItemDocument(restaurantId, itemId);

  const groups = (item.customizationGroups || []).map((g) => g.toObject ? g.toObject() : { ...g });

  return {
    itemId,
    groups,
    total: groups.length,
  };
};

// GET SINGLE CUSTOMIZATION GROUP
export const getCustomizationGroup = async (restaurantId, itemId, groupId) => {
  validateObjectId(groupId, "customization group ID");

  const item = await getMenuItemDocument(restaurantId, itemId);

  const group = item.customizationGroups.id(groupId);

  if (!group) {
    throw createError("Customization group not found", 404);
  }

  return group.toObject ? group.toObject() : { ...group };
};

// CREATE CUSTOMIZATION GROUP
export const createCustomizationGroup = async (restaurantId, itemId, data = {}) => {
  const {
    name,
    description = "",
    selectionType = "single",
    isRequired = false,
    minSelections = 0,
    maxSelections = 1,
    isActive = true,
    sortOrder = 0,
    options = [],
  } = data;

  if (!name?.trim()) {
    throw createError("Group name is required");
  }

  const trimmedName = name.trim();

  if (trimmedName.length > 100) {
    throw createError("Group name must not exceed 100 characters");
  }

  if (!["single", "multiple"].includes(selectionType)) {
    throw createError('Invalid selection type. Allowed: "single" or "multiple"');
  }

  const parsedMin = Number(minSelections);
  const parsedMax = Number(maxSelections);

  if (Number.isNaN(parsedMin) || !Number.isInteger(parsedMin) || parsedMin < 0) {
    throw createError("minSelections must be a non-negative integer");
  }

  if (Number.isNaN(parsedMax) || !Number.isInteger(parsedMax) || parsedMax < 1) {
    throw createError("maxSelections must be a positive integer");
  }

  validateSelectionConfig(selectionType, isRequired, parsedMin, parsedMax);
  validateOptions(options, selectionType, parsedMin, parsedMax);

  const item = await getMenuItemDocument(restaurantId, itemId);

  const group = {
    _id: new mongoose.Types.ObjectId(),
    name: trimmedName,
    description: String(description ?? "").trim(),
    selectionType,
    isRequired: Boolean(isRequired),
    minSelections: parsedMin,
    maxSelections: parsedMax,
    isActive: Boolean(isActive),
    sortOrder: Number(sortOrder) || 0,
    options: options.map((opt) => ({
      _id: new mongoose.Types.ObjectId(),
      name: opt.name.trim(),
      description: String(opt.description ?? "").trim(),
      additionalPrice: Number(opt.additionalPrice) || 0,
      isAvailable: opt.isAvailable !== false,
      isDefault: Boolean(opt.isDefault),
      sortOrder: Number(opt.sortOrder) || 0,
    })),
  };

  item.customizationGroups.push(group);
  item.markModified("customizationGroups");
  await item.save();

  return group.toObject ? group.toObject() : { ...group };
};

// UPDATE CUSTOMIZATION GROUP
export const updateCustomizationGroup = async (
  restaurantId,
  itemId,
  groupId,
  data = {}
) => {
  validateObjectId(groupId, "customization group ID");

  const item = await getMenuItemDocument(restaurantId, itemId);

  const group = item.customizationGroups.id(groupId);

  if (!group) {
    throw createError("Customization group not found", 404);
  }

  const {
    name,
    description,
    selectionType,
    isRequired,
    minSelections,
    maxSelections,
    isActive,
    sortOrder,
    options,
  } = data;

  if (name !== undefined) {
    if (!name?.trim()) {
      throw createError("Group name cannot be empty");
    }

    const trimmedName = name.trim();

    if (trimmedName.length > 100) {
      throw createError("Group name must not exceed 100 characters");
    }

    group.name = trimmedName;
  }

  if (description !== undefined) {
    group.description = String(description ?? "").trim();
  }

  const newSelectionType = selectionType !== undefined ? selectionType : group.selectionType;
  const newIsRequired = isRequired !== undefined ? isRequired : group.isRequired;
  const newMinSelections = minSelections !== undefined ? Number(minSelections) : group.minSelections;
  const newMaxSelections = maxSelections !== undefined ? Number(maxSelections) : group.maxSelections;

  if (selectionType !== undefined && !["single", "multiple"].includes(selectionType)) {
    throw createError('Invalid selection type. Allowed: "single" or "multiple"');
  }

  if (minSelections !== undefined) {
    if (Number.isNaN(newMinSelections) || !Number.isInteger(newMinSelections) || newMinSelections < 0) {
      throw createError("minSelections must be a non-negative integer");
    }
  }

  if (maxSelections !== undefined) {
    if (Number.isNaN(newMaxSelections) || !Number.isInteger(newMaxSelections) || newMaxSelections < 1) {
      throw createError("maxSelections must be a positive integer");
    }
  }

  validateSelectionConfig(newSelectionType, newIsRequired, newMinSelections, newMaxSelections);

  const currentOptions = options !== undefined ? options : group.options.toObject ? group.options.toObject() : [...group.options];
  validateOptions(currentOptions, newSelectionType, newMinSelections, newMaxSelections);

  if (selectionType !== undefined) {
    group.selectionType = selectionType;
  }

  if (isRequired !== undefined) {
    group.isRequired = Boolean(isRequired);
  }

  if (minSelections !== undefined) {
    group.minSelections = newMinSelections;
  }

  if (maxSelections !== undefined) {
    group.maxSelections = newMaxSelections;
  }

  if (isActive !== undefined) {
    group.isActive = Boolean(isActive);
  }

  if (sortOrder !== undefined) {
    group.sortOrder = Number(sortOrder) || 0;
  }

  if (options !== undefined) {
    group.options = options.map((opt) => ({
      _id: opt._id || new mongoose.Types.ObjectId(),
      name: opt.name.trim(),
      description: String(opt.description ?? "").trim(),
      additionalPrice: Number(opt.additionalPrice) || 0,
      isAvailable: opt.isAvailable !== false,
      isDefault: Boolean(opt.isDefault),
      sortOrder: Number(opt.sortOrder) || 0,
    }));
    group.markModified("options");
  }

  item.markModified("customizationGroups");
  await item.save();

  return group.toObject ? group.toObject() : { ...group };
};

// DELETE CUSTOMIZATION GROUP
export const deleteCustomizationGroup = async (restaurantId, itemId, groupId) => {
  validateObjectId(groupId, "customization group ID");

  const item = await getMenuItemDocument(restaurantId, itemId);

  const group = item.customizationGroups.id(groupId);

  if (!group) {
    throw createError("Customization group not found", 404);
  }

  item.customizationGroups.pull(groupId);
  item.markModified("customizationGroups");
  await item.save();

  return { id: groupId };
};

// UPDATE CUSTOMIZATION GROUP STATUS
export const updateCustomizationGroupStatus = async (
  restaurantId,
  itemId,
  groupId,
  isActive
) => {
  if (typeof isActive !== "boolean") {
    throw createError("isActive must be true or false");
  }

  validateObjectId(groupId, "customization group ID");

  const item = await getMenuItemDocument(restaurantId, itemId);

  const group = item.customizationGroups.id(groupId);

  if (!group) {
    throw createError("Customization group not found", 404);
  }

  group.isActive = isActive;
  item.markModified("customizationGroups");
  await item.save();

  return group.toObject ? group.toObject() : { ...group };
};

// UPDATE CUSTOMIZATION OPTION STATUS
export const updateCustomizationOptionStatus = async (
  restaurantId,
  itemId,
  groupId,
  optionId,
  isAvailable
) => {
  if (typeof isAvailable !== "boolean") {
    throw createError("isAvailable must be true or false");
  }

  validateObjectId(groupId, "customization group ID");
  validateObjectId(optionId, "option ID");

  const item = await getMenuItemDocument(restaurantId, itemId);

  const group = item.customizationGroups.id(groupId);

  if (!group) {
    throw createError("Customization group not found", 404);
  }

  const option = group.options.id(optionId);

  if (!option) {
    throw createError("Option not found", 404);
  }

  option.isAvailable = isAvailable;
  group.markModified("options");
  item.markModified("customizationGroups");
  await item.save();

  return option.toObject ? option.toObject() : { ...option };
};
