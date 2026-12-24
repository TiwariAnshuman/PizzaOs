
import * as staffService from "../services/staffService.js";

const handleError = (res, error) => {
  // Duplicate email inside the same restaurant.
  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      message: "A user with this email already exists",
    });
  }

  // Mongoose validation errors.
  if (error.name === "ValidationError") {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  // Invalid MongoDB ObjectId.
  if (error.name === "CastError") {
    return res.status(400).json({
      success: false,
      message: "Invalid staff ID",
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

// GET ALL STAFF
export const getStaff = async (req, res) => {
  try {
    const result = await staffService.listStaff(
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

// GET STAFF MEMBER
export const getStaffMember = async (req, res) => {
  try {
    const staff = await staffService.getStaffById(
      req.user.restaurantId,
      req.params.id
    );

    return res.status(200).json({
      success: true,
      staff,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// CREATE STAFF MEMBER
export const createStaffMember = async (req, res) => {
  try {
    const staff = await staffService.createStaff(
      req.user.restaurantId,
      req.body
    );

    return res.status(201).json({
      success: true,
      message: "Staff member created successfully",
      staff,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// UPDATE STAFF MEMBER
export const editStaffMember = async (req, res) => {
  try {
    const staff = await staffService.updateStaff(
      req.user.restaurantId,
      req.params.id,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: "Staff member updated successfully",
      staff,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// CHANGE STAFF STATUS
export const changeStaffStatus = async (req, res) => {
  try {
    const staff = await staffService.updateStaffStatus(
      req.user.restaurantId,
      req.params.id,
      req.body.isActive,
      req.user.id
    );

    return res.status(200).json({
      success: true,
      message: `Staff member ${
        staff.isActive ? "activated" : "deactivated"
      } successfully`,
      staff,
    });
  } catch (error) {
    return handleError(res, error);
  }
};
