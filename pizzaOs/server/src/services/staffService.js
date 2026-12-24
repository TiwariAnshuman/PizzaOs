
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

import User from "../models/User.js";
import { ROLES } from "../constants/roles.js";

// Staff roles that an admin can assign.
// Admin accounts cannot be created or modified through staff management.
const allowedStaffRoles = [
  ROLES.MANAGER,
  ROLES.CASHIER,
  ROLES.KITCHEN,
];

// Create an error with an HTTP status code.
const createError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

// Validate MongoDB ObjectId.
const validateObjectId = (id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw createError("Invalid staff ID", 400);
  }
};

// Remove sensitive fields before returning user data.
const sanitizeUser = (user) => {
  const data = user.toObject ? user.toObject() : { ...user };

  delete data.password;
  delete data.refreshTokenHash;

  return data;
};

// Find staff member within the current restaurant.
const getStaffDocument = async (restaurantId, staffId) => {
  validateObjectId(staffId);

  const staff = await User.findOne({
    _id: staffId,
    restaurantId,
  }).select("+password");

  if (!staff) {
    throw createError("Staff member not found", 404);
  }

  return staff;
};

// GET STAFF LIST
export const listStaff = async (restaurantId, query = {}) => {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);

  const limit = Math.min(
    100,
    Math.max(1, Number.parseInt(query.limit, 10) || 10)
  );

  const filter = { restaurantId };

  // Search by name, email or phone.
  if (query.search?.trim()) {
    const escapedSearch = query.search
      .trim()
      .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    const searchRegex = new RegExp(escapedSearch, "i");

    filter.$or = [
      { name: searchRegex },
      { email: searchRegex },
      { phone: searchRegex },
    ];
  }

  // Filter by role.
  if (query.role && allowedStaffRoles.includes(query.role)) {
    filter.role = query.role;
  }

  // Filter by active status.
  if (query.status === "active") {
    filter.isActive = true;
  } else if (query.status === "inactive") {
    filter.isActive = false;
  }

  const skip = (page - 1) * limit;

  const [staff, total] = await Promise.all([
    User.find(filter)
      .select("-password -refreshTokenHash")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    User.countDocuments(filter),
  ]);

  return {
    staff,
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

// GET SINGLE STAFF MEMBER
export const getStaffById = async (restaurantId, staffId) => {
  const staff = await getStaffDocument(restaurantId, staffId);

  return sanitizeUser(staff);
};

// CREATE STAFF MEMBER
export const createStaff = async (restaurantId, data = {}) => {
  const { name, email, password, role, phone = "" } = data;

  if (!name?.trim()) {
    throw createError("Name is required");
  }

  if (!email?.trim()) {
    throw createError("Email is required");
  }

  if (!password || password.length < 8) {
    throw createError("Password must contain at least 8 characters");
  }

  if (!allowedStaffRoles.includes(role)) {
    throw createError("Invalid staff role");
  }

  const normalizedEmail = email.trim().toLowerCase();

  const existingStaff = await User.findOne({
    restaurantId,
    email: normalizedEmail,
  });

  if (existingStaff) {
    throw createError("A staff member with this email already exists", 409);
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  const staff = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password: hashedPassword,
    role,
    phone: String(phone ?? "").trim(),
    restaurantId,
  });

  return sanitizeUser(staff);
};

// UPDATE STAFF MEMBER
export const updateStaff = async (restaurantId, staffId, data = {}) => {
  const staff = await getStaffDocument(restaurantId, staffId);

  if (staff.role === ROLES.ADMIN) {
    throw createError("Admin account cannot be edited here", 403);
  }

  const { name, email, phone, role } = data;

  if (name !== undefined) {
    if (!name.trim()) {
      throw createError("Name cannot be empty");
    }

    staff.name = name.trim();
  }

  if (email !== undefined) {
    if (!email.trim()) {
      throw createError("Email cannot be empty");
    }

    const normalizedEmail = email.trim().toLowerCase();

    const duplicate = await User.findOne({
      restaurantId,
      email: normalizedEmail,
      _id: { $ne: staffId },
    });

    if (duplicate) {
      throw createError("This email is already used by another staff member", 409);
    }

    staff.email = normalizedEmail;
  }

  if (phone !== undefined) {
    staff.phone = String(phone ?? "").trim();
  }

  if (role !== undefined) {
    if (!allowedStaffRoles.includes(role)) {
      throw createError("Invalid staff role");
    }

    staff.role = role;
  }

  await staff.save();

  return sanitizeUser(staff);
};

// ACTIVATE / DEACTIVATE STAFF MEMBER
export const updateStaffStatus = async (
  restaurantId,
  staffId,
  isActive,
  currentUserId
) => {
  if (typeof isActive !== "boolean") {
    throw createError("isActive must be true or false");
  }

  const staff = await getStaffDocument(restaurantId, staffId);

  if (staff.role === ROLES.ADMIN) {
    throw createError("Admin account status cannot be changed here", 403);
  }

  if (staff._id.toString() === currentUserId.toString()) {
    throw createError("You cannot deactivate your own account", 403);
  }

  staff.isActive = isActive;

  // Invalidate the stored refresh session when deactivated.
  if (!isActive) {
    staff.refreshTokenHash = null;
  }

  await staff.save();

  return sanitizeUser(staff);
};
