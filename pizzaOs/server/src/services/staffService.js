
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import { ROLES } from "../constants/roles.js";

const createError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const allowedStaffRoles = [
  ROLES.MANAGER,
  ROLES.CASHIER,
  ROLES.KITCHEN,
];

const sanitizeUser = (user) => {
  if (!user) return null;

  const data = user.toObject ? user.toObject() : { ...user };

  delete data.password;
  delete data.refreshTokenHash;

  return data;
};

const validateStaffId = (id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw createError("Invalid staff ID", 400);
  }
};

const getStaffDocument = async (restaurantId, staffId) => {
  validateStaffId(staffId);

  const staff = await User.findOne({
    _id: staffId,
    restaurantId,
  }).select("+password");

  if (!staff) {
    throw createError("Staff member not found", 404);
  }

  return staff;
};

// LIST STAFF
export const listStaff = async (restaurantId, query = {}) => {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(
    100,
    Math.max(1, Number.parseInt(query.limit, 10) || 10)
  );

  const filter = { restaurantId };

  if (query.role) {
    if (!allowedStaffRoles.includes(query.role)) {
      throw createError("Invalid staff role", 400);
    }

    filter.role = query.role;
  }

  if (query.status === "active") {
    filter.isActive = true;
  } else if (query.status === "inactive") {
    filter.isActive = false;
  } else if (query.status && query.status !== "all") {
    throw createError("Invalid status filter", 400);
  }

  if (query.search) {
    const search = String(query.search).trim().slice(0, 100);

    if (search) {
      const escapedSearch = search.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

      filter.$or = [
        { name: { $regex: escapedSearch, $options: "i" } },
        { email: { $regex: escapedSearch, $options: "i" } },
        { phone: { $regex: escapedSearch, $options: "i" } },
      ];
    }
  }

  const [staff, total] = await Promise.all([
    User.find(filter)
      .select("-password -refreshTokenHash")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),

    User.countDocuments(filter),
  ]);

  return {
    staff,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// GET ONE STAFF MEMBER
export const getStaffById = async (restaurantId, staffId) => {
  validateStaffId(staffId);

  const staff = await User.findOne({
    _id: staffId,
    restaurantId,
  }).select("-password -refreshTokenHash");

  if (!staff) {
    throw createError("Staff member not found", 404);
  }

  return staff;
};

// CREATE STAFF
export const createStaff = async (restaurantId, data = {}) => {
  const { name, email, password, role, phone = "" } = data;

  if (
    typeof name !== "string" ||
    typeof email !== "string" ||
    typeof password !== "string"
  ) {
    throw createError("Name, email and password are required", 400);
  }

  const normalizedName = name.trim();
  const normalizedEmail = email.trim().toLowerCase();

  if (normalizedName.length < 2 || normalizedName.length > 60) {
    throw createError("Name must be between 2 and 60 characters", 400);
  }

  if (password.length < 8 || password.length > 128) {
    throw createError("Password must be between 8 and 128 characters", 400);
  }

  if (!allowedStaffRoles.includes(role)) {
    throw createError("Invalid staff role", 400);
  }

  const existingUser = await User.findOne({
    restaurantId,
    email: normalizedEmail,
  });

  if (existingUser) {
    throw createError("A user with this email already exists", 409);
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  const staff = await User.create({
    name: normalizedName,
    email: normalizedEmail,
    password: hashedPassword,
    role,
    phone: String(phone).trim(),
    restaurantId,
  });

  return sanitizeUser(staff);
};

// UPDATE STAFF DETAILS
export const updateStaff = async (
  restaurantId,
  staffId,
  data = {}
) => {
  const staff = await getStaffDocument(restaurantId, staffId);

  // Admin accounts cannot be edited through staff management.
  if (staff.role === ROLES.ADMIN) {
    throw createError("Admin accounts cannot be modified here", 403);
  }

  const updates = {};

  if (data.name !== undefined) {
    if (typeof data.name !== "string") {
      throw createError("Invalid name", 400);
    }

    const name = data.name.trim();

    if (name.length < 2 || name.length > 60) {
      throw createError("Name must be between 2 and 60 characters", 400);
    }

    updates.name = name;
  }

  if (data.email !== undefined) {
    if (typeof data.email !== "string") {
      throw createError("Invalid email", 400);
    }

    updates.email = data.email.trim().toLowerCase();
  }

  if (data.phone !== undefined) {
    if (typeof data.phone !== "string") {
      throw createError("Invalid phone number", 400);
    }

    updates.phone = data.phone.trim();
  }

  if (data.role !== undefined) {
    if (!allowedStaffRoles.includes(data.role)) {
      throw createError("Invalid staff role", 400);
    }

    updates.role = data.role;
  }

  if (Object.keys(updates).length === 0) {
    throw createError("No valid fields provided for update", 400);
  }

  Object.assign(staff, updates);
  await staff.save();

  return sanitizeUser(staff);
};

// ACTIVATE / DEACTIVATE STAFF
export const updateStaffStatus = async (
  restaurantId,
  staffId,
  isActive,
  currentUserId
) => {
  if (typeof isActive !== "boolean") {
    throw createError("isActive must be a boolean", 400);
  }

  validateStaffId(staffId);

  if (staffId.toString() === currentUserId?.toString()) {
    throw createError("You cannot change your own account status", 400);
  }

  const staff = await User.findOne({
    _id: staffId,
    restaurantId,
  });

  if (!staff) {
    throw createError("Staff member not found", 404);
  }

  if (staff.role === ROLES.ADMIN) {
    throw createError("Admin account status cannot be changed here", 403);
  }

  staff.isActive = isActive;

  // Invalidate any existing refresh session when deactivated.
  if (!isActive) {
    staff.refreshTokenHash = null;
  }

  await staff.save();

  return sanitizeUser(staff);
};
