import * as menuItemService from "../services/menuItemService.js";

const handleError = (res, error) => {
  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      message: "A menu item with this SKU already exists",
    });
  }

  if (error.name === "ValidationError") {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  if (error.name === "CastError") {
    return res.status(400).json({
      success: false,
      message: "Invalid ID",
    });
  }

  return res.status(error.statusCode || 500).json({
    success: false,
    message:
      error.statusCode
        ? error.message
        : "Internal server error",
  });
};

// GET ALL MENU ITEMS
export const getMenuItems = async (req, res) => {
  try {
    const result = await menuItemService.listMenuItems(
      req.user.restaurantId,
      req.query
    );

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// GET SINGLE MENU ITEM
export const getMenuItem = async (req, res) => {
  try {
    const item = await menuItemService.getMenuItemById(
      req.user.restaurantId,
      req.params.id
    );

    return res.status(200).json({
      success: true,
      item,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// CREATE MENU ITEM
export const createMenuItem = async (req, res) => {
  try {
    const item = await menuItemService.createMenuItem(
      req.user.restaurantId,
      req.body
    );

    return res.status(201).json({
      success: true,
      message: "Menu item created successfully",
      item,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// UPDATE MENU ITEM
export const updateMenuItem = async (req, res) => {
  try {
    const item = await menuItemService.updateMenuItem(
      req.user.restaurantId,
      req.params.id,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: "Menu item updated successfully",
      item,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// UPDATE AVAILABILITY
export const updateMenuItemAvailability = async (req, res) => {
  try {
    const item = await menuItemService.updateMenuItemAvailability(
      req.user.restaurantId,
      req.params.id,
      req.body.isAvailable
    );

    return res.status(200).json({
      success: true,
      message: `Menu item ${
        item.isAvailable ? "marked available" : "marked unavailable"
      } successfully`,
      item,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// UPDATE STATUS
export const updateMenuItemStatus = async (req, res) => {
  try {
    const item = await menuItemService.updateMenuItemStatus(
      req.user.restaurantId,
      req.params.id,
      req.body.isActive
    );

    return res.status(200).json({
      success: true,
      message: `Menu item ${
        item.isActive ? "activated" : "deactivated"
      } successfully`,
      item,
    });
  } catch (error) {
    return handleError(res, error);
  }
};
