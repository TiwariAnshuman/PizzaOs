import * as categoryService from "../services/categoryService.js";

const handleError = (res, error) => {
  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      message: "A category with this name already exists",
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
      message: "Invalid category ID",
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

// GET ALL CATEGORIES
export const getCategories = async (req, res) => {
  try {
    const result = await categoryService.listCategories(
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

// GET SINGLE CATEGORY
export const getCategory = async (req, res) => {
  try {
    const category = await categoryService.getCategoryById(
      req.user.restaurantId,
      req.params.id
    );

    return res.status(200).json({
      success: true,
      category,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// CREATE CATEGORY
export const createCategory = async (req, res) => {
  try {
    const category = await categoryService.createCategory(
      req.user.restaurantId,
      req.body
    );

    return res.status(201).json({
      success: true,
      message: "Category created successfully",
      category,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// UPDATE CATEGORY
export const updateCategory = async (req, res) => {
  try {
    const category = await categoryService.updateCategory(
      req.user.restaurantId,
      req.params.id,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: "Category updated successfully",
      category,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// UPDATE CATEGORY STATUS
export const updateCategoryStatus = async (req, res) => {
  try {
    const category = await categoryService.updateCategoryStatus(
      req.user.restaurantId,
      req.params.id,
      req.body.isActive
    );

    return res.status(200).json({
      success: true,
      message: `Category ${
        category.isActive ? "activated" : "deactivated"
      } successfully`,
      category,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// DELETE CATEGORY
export const deleteCategory = async (req, res) => {
  try {
    await categoryService.deleteCategory(
      req.user.restaurantId,
      req.params.id
    );

    return res.status(200).json({
      success: true,
      message: "Category deleted successfully",
    });
  } catch (error) {
    return handleError(res, error);
  }
};
