import * as customizationService from "../services/customizationService.js";

const handleError = (res, error) => {
  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      message: "Duplicate key error",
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

// GET ALL CUSTOMIZATION GROUPS FOR A MENU ITEM
export const getCustomizationGroups = async (req, res) => {
  try {
    const result = await customizationService.listCustomizationGroups(
      req.user.restaurantId,
      req.params.itemId
    );

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// GET SINGLE CUSTOMIZATION GROUP
export const getCustomizationGroup = async (req, res) => {
  try {
    const group = await customizationService.getCustomizationGroup(
      req.user.restaurantId,
      req.params.itemId,
      req.params.groupId
    );

    return res.status(200).json({
      success: true,
      group,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// CREATE CUSTOMIZATION GROUP
export const createCustomizationGroup = async (req, res) => {
  try {
    const group = await customizationService.createCustomizationGroup(
      req.user.restaurantId,
      req.params.itemId,
      req.body
    );

    return res.status(201).json({
      success: true,
      message: "Customization group created successfully",
      group,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// UPDATE CUSTOMIZATION GROUP
export const updateCustomizationGroup = async (req, res) => {
  try {
    const group = await customizationService.updateCustomizationGroup(
      req.user.restaurantId,
      req.params.itemId,
      req.params.groupId,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: "Customization group updated successfully",
      group,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// DELETE CUSTOMIZATION GROUP
export const deleteCustomizationGroup = async (req, res) => {
  try {
    await customizationService.deleteCustomizationGroup(
      req.user.restaurantId,
      req.params.itemId,
      req.params.groupId
    );

    return res.status(200).json({
      success: true,
      message: "Customization group deleted successfully",
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// UPDATE CUSTOMIZATION GROUP STATUS
export const updateCustomizationGroupStatus = async (req, res) => {
  try {
    const group = await customizationService.updateCustomizationGroupStatus(
      req.user.restaurantId,
      req.params.itemId,
      req.params.groupId,
      req.body.isActive
    );

    return res.status(200).json({
      success: true,
      message: `Customization group ${
        group.isActive ? "activated" : "deactivated"
      } successfully`,
      group,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// UPDATE CUSTOMIZATION OPTION STATUS
export const updateCustomizationOptionStatus = async (req, res) => {
  try {
    const option = await customizationService.updateCustomizationOptionStatus(
      req.user.restaurantId,
      req.params.itemId,
      req.params.groupId,
      req.params.optionId,
      req.body.isAvailable
    );

    return res.status(200).json({
      success: true,
      message: `Option ${
        option.isAvailable ? "marked available" : "marked unavailable"
      } successfully`,
      option,
    });
  } catch (error) {
    return handleError(res, error);
  }
};
