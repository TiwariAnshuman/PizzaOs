import mongoose from "mongoose";

import Order from "../models/Order.js";
import Sequence from "../models/Sequence.js";
import MenuItem from "../models/MenuItem.js";
import Restaurant from "../models/Restaurant.js";
import {
  ORDER_NUMBER_PREFIX,
  ORDER_NUMBER_PADDING,
} from "../constants/orderConstants.js";
import {
  normalizePhone,
  isValidIndianMobile,
} from "../utils/phoneUtils.js";
import {
  ORDER_TYPES,
  ORDER_TYPE_VALUES,
  ORDER_STATUSES,
  ORDER_STATUS_TRANSITIONS,
  ORDER_STATUS_TIMESTAMP_FIELD,
  ORDER_STATUS_VALUES,
} from "../constants/orderConstants.js";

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

// Generate a restaurant-specific order number using an atomic counter.
export const generateOrderNumber = async (restaurantId) => {
  validateObjectId(restaurantId, "restaurant ID");

  const sequence = await Sequence.findOneAndUpdate(
    { _id: restaurantId },
    { $inc: { orderCounter: 1 } },
    { upsert: true, returnDocument: "after" }
  );

  if (!sequence) {
    throw createError("Unable to generate order number", 500);
  }

  const padded = String(sequence.orderCounter).padStart(
    ORDER_NUMBER_PADDING,
    "0"
  );

  return `${ORDER_NUMBER_PREFIX}-${padded}`;
};

const ALLOWED_SORT_FIELDS = ["createdAt", "orderNumber", "totalAmount", "subtotal"];

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Parse a date filter. Date-only values (YYYY-MM-DD) are interpreted as
// Asia/Kolkata (UTC+05:30, no DST) boundaries so the end date is inclusive.
const parseDateBoundary = (value, isEnd) => {
  if (value === undefined || value === null || value === "") return null;
  const str = String(value).trim();

  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    return isEnd
      ? new Date(`${str}T23:59:59.999+05:30`)
      : new Date(`${str}T00:00:00+05:30`);
  }

  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) {
    throw createError(`Invalid date: ${value}`, 400);
  }
  return parsed;
};

const parseEnumList = (value, allowed, label) => {
  if (value === undefined || value === null || value === "") return null;
  const parts = String(value)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.length === 0) return null;

  const invalid = parts.filter((p) => !allowed.includes(p));
  if (invalid.length > 0) {
    throw createError(`Invalid ${label}. Allowed: ${allowed.join(", ")}`, 400);
  }
  return parts;
};

const parseObjectIdList = (value, label) => {
  if (value === undefined || value === null || value === "") return null;
  const parts = String(value)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.length === 0) return null;

  for (const p of parts) {
    if (!mongoose.Types.ObjectId.isValid(p)) {
      throw createError(`Invalid ${label}`, 400);
    }
  }
  return parts;
};

const parseNonNegativeInt = (value, label) => {
  if (value === undefined || value === null || value === "") return null;
  const n = Number(value);
  if (Number.isNaN(n) || !Number.isInteger(n) || n < 0) {
    throw createError(`Invalid ${label}`, 400);
  }
  return n;
};

const parsePage = (value) => {
  if (value === undefined || value === null || value === "") return 1;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) {
    throw createError("Invalid page number", 400);
  }
  return n;
};

const parseLimit = (value) => {
  if (value === undefined || value === null || value === "") return 10;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) {
    throw createError("Invalid limit", 400);
  }
  if (n > 100) {
    throw createError("Limit cannot exceed 100", 400);
  }
  return n;
};

const parseSortOrder = (value) => {
  if (value === undefined || value === null || value === "") return "desc";
  const v = String(value).toLowerCase();
  if (v !== "asc" && v !== "desc") {
    throw createError("Invalid sortOrder. Allowed: asc, desc", 400);
  }
  return v;
};

// LIST ORDERS (restaurant-scoped, with search/filter/sort/pagination)
export const listOrders = async (restaurantId, query = {}) => {
  const page = parsePage(query.page);
  const limit = parseLimit(query.limit);
  let sortOrder = parseSortOrder(query.sortOrder);

  let sortBy = "createdAt";
  if (query.sortBy !== undefined && query.sortBy !== null && query.sortBy !== "") {
    const rawSortBy = String(query.sortBy);
    const sortDesc = rawSortBy.startsWith("-");
    const sortField = sortDesc ? rawSortBy.slice(1) : rawSortBy;
    if (!ALLOWED_SORT_FIELDS.includes(sortField)) {
      throw createError(
        `Invalid sort field. Allowed: ${ALLOWED_SORT_FIELDS.join(", ")}`,
        400
      );
    }
    sortBy = sortField;
    if (sortDesc && (query.sortOrder === undefined || query.sortOrder === null || query.sortOrder === "")) {
      sortOrder = "desc";
    }
  }

  const filter = { restaurantId };

  // Search across order number, customer name and phone (case-insensitive).
  const search = query.search?.trim();
  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");
    filter.$or = [
      { orderNumber: regex },
      { customerName: regex },
      { customerPhone: regex },
    ];
  }

  const statusList = parseEnumList(query.status, ORDER_STATUS_VALUES, "status");
  if (statusList) filter.orderStatus = { $in: statusList };

  const typeList = parseEnumList(query.orderType, ORDER_TYPE_VALUES, "orderType");
  if (typeList) filter.orderType = { $in: typeList };

  const createdByList = parseObjectIdList(query.createdBy, "createdBy ID");
  if (createdByList) filter.createdBy = { $in: createdByList };

  const assignedStaffList = parseObjectIdList(query.assignedStaff, "assignedStaff ID");
  if (assignedStaffList) filter.assignedStaff = { $in: assignedStaffList };

  const minTotal = parseNonNegativeInt(query.minTotal, "minimum total");
  if (minTotal !== null) {
    filter.totalAmount = { ...(filter.totalAmount || {}), $gte: minTotal };
  }

  const maxTotal = parseNonNegativeInt(query.maxTotal, "maximum total");
  if (maxTotal !== null) {
    filter.totalAmount = { ...(filter.totalAmount || {}), $lte: maxTotal };
  }

  const startDate = parseDateBoundary(query.startDate, false);
  const endDate = parseDateBoundary(query.endDate, true);
  if (startDate && endDate && startDate > endDate) {
    throw createError("startDate must be before or equal to endDate", 400);
  }
  if (startDate) filter.createdAt = { ...(filter.createdAt || {}), $gte: startDate };
  if (endDate) filter.createdAt = { ...(filter.createdAt || {}), $lte: endDate };

  const skip = (page - 1) * limit;
  const sort = { [sortBy]: sortOrder === "asc" ? 1 : -1 };

  const includeSummary =
    query.includeSummary === "true" || query.includeSummary === "1";

  // Summary excludes the status filter so it provides a useful status breakdown.
  const summaryFilter = { ...filter };
  delete summaryFilter.orderStatus;

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .populate("createdBy", "name email")
      .populate("assignedStaff", "name email")
      .lean(),

    Order.countDocuments(filter),
  ]);

  let summary = null;
  if (includeSummary) {
    const [sTotal, pending, preparing, completed, cancelled] =
      await Promise.all([
        Order.countDocuments(summaryFilter),
        Order.countDocuments({ ...summaryFilter, orderStatus: ORDER_STATUSES.PENDING }),
        Order.countDocuments({ ...summaryFilter, orderStatus: ORDER_STATUSES.PREPARING }),
        Order.countDocuments({ ...summaryFilter, orderStatus: ORDER_STATUSES.COMPLETED }),
        Order.countDocuments({ ...summaryFilter, orderStatus: ORDER_STATUSES.CANCELLED }),
      ]);

    summary = { total: sTotal, pending, preparing, completed, cancelled };
  }

  return {
    orders,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page * limit < total,
      hasPrevPage: page > 1,
    },
    summary,
  };
};

// GET SINGLE ORDER (restaurant-scoped, snapshots only)
export const getOrderById = async (restaurantId, orderId) => {
  validateObjectId(orderId, "order ID");

  const order = await Order.findOne({
    _id: orderId,
    restaurantId,
  })
    .populate("createdBy", "name email")
    .populate("assignedStaff", "name email")
    .lean();

  if (!order) {
    throw createError("Order not found", 404);
  }

  return order;
};

// UPDATE ORDER STATUS (lifecycle-guarded, atomic, history + timestamps)
// The conditional filter on the current status makes the write optimistic-concurrency safe:
// if the status changed between the read and the write, the update matches 0 docs -> 409.
export const updateOrderStatus = async (restaurantId, userId, orderId, newStatus, note, cancellationReason) => {
  validateObjectId(orderId, "order ID");

  if (newStatus === undefined || newStatus === null || newStatus === "") {
    throw createError("status is required", 400);
  }
  if (!ORDER_STATUS_VALUES.includes(newStatus)) {
    throw createError(`Invalid status. Allowed: ${ORDER_STATUS_VALUES.join(", ")}`, 400);
  }

  const current = await Order.findOne({ _id: orderId, restaurantId }).lean();
  if (!current) {
    throw createError("Order not found", 404);
  }

  const isTerminal =
    current.orderStatus === ORDER_STATUSES.COMPLETED ||
    current.orderStatus === ORDER_STATUSES.CANCELLED;

  if (isTerminal) {
    if (current.orderStatus === newStatus) {
      throw createError(`Order is already ${current.orderStatus}`, 409);
    }
    throw createError(`Cannot transition from ${current.orderStatus} to ${newStatus} (order is closed)`, 400);
  }

  if (current.orderStatus === newStatus) {
    throw createError(`Order is already ${newStatus}`, 409);
  }

  const allowed = ORDER_STATUS_TRANSITIONS[current.orderStatus] || [];
  if (!allowed.includes(newStatus)) {
    throw createError(`Invalid status transition from ${current.orderStatus} to ${newStatus}`, 400);
  }

  if (newStatus === ORDER_STATUSES.CANCELLED && (!cancellationReason || !String(cancellationReason).trim())) {
    throw createError("Cancellation reason is required when cancelling an order", 400);
  }

  const now = new Date();
  const timestampField = ORDER_STATUS_TIMESTAMP_FIELD[newStatus];

  const historyEntry = {
    fromStatus: current.orderStatus,
    toStatus: newStatus,
    changedBy: userId,
    timestamp: now,
  };
  if (note != null && String(note).trim()) historyEntry.note = String(note).trim();
  if (newStatus === ORDER_STATUSES.CANCELLED) historyEntry.cancellationReason = String(cancellationReason).trim();

  const update = {
    $set: { orderStatus: newStatus },
    $push: { statusHistory: historyEntry },
  };
  if (timestampField) update.$set[timestampField] = now;

  const updated = await Order.findOneAndUpdate(
    { _id: orderId, restaurantId, orderStatus: current.orderStatus },
    update,
    { new: true, runValidators: true }
  ).lean();

  if (!updated) {
    throw createError("Order status was modified by another request. Please retry.", 409);
  }

  return updated;
};

// Convert a rupee amount (as stored on the menu) to integer paise.
const rupeesToPaise = (rupees) => Math.round(Number(rupees) * 100);

// Normalize an ObjectId-like value, throwing if invalid.
const assertObjectId = (value, label) => {
  validateObjectId(value, label);
  return new mongoose.Types.ObjectId(value);
};

// Validate and price a single order line item.
const buildOrderItem = async (restaurantId, rawItem, index) => {
  if (!rawItem || typeof rawItem !== "object") {
    throw createError(`Item at position ${index + 1} is invalid`, 400);
  }

  const { menuItemId, quantity, selectedCustomizations, specialInstructions } = rawItem;

  if (menuItemId === undefined || menuItemId === null || menuItemId === "") {
    throw createError(`Item at position ${index + 1} is missing menuItemId`, 400);
  }

  const itemObjectId = assertObjectId(menuItemId, "menu item ID");

  // Quantity must be a positive integer.
  const qty = Number(quantity);
  if (quantity === undefined || quantity === null || quantity === "") {
    throw createError(`Item at position ${index + 1} is missing quantity`, 400);
  }
  if (Number.isNaN(qty) || !Number.isInteger(qty) || qty < 1) {
    throw createError(`Item at position ${index + 1} quantity must be a positive integer`, 400);
  }

  // Fetch the authoritative menu item scoped to the restaurant.
  const menuItem = await MenuItem.findOne({
    _id: itemObjectId,
    restaurantId,
  });

  if (!menuItem) {
    throw createError(`Menu item at position ${index + 1} not found`, 404);
  }

  if (!menuItem.isActive) {
    throw createError(`Menu item "${menuItem.name}" is not active`, 400);
  }

  if (!menuItem.isAvailable) {
    throw createError(`Menu item "${menuItem.name}" is unavailable`, 400);
  }

  if (typeof menuItem.price !== "number" || !Number.isFinite(menuItem.price) || menuItem.price < 0) {
    throw createError(`Menu item "${menuItem.name}" has an invalid price`, 400);
  }

  // Base price in paise (menu stores rupees).
  const basePricePaise = rupeesToPaise(menuItem.price);

  // Group selections by groupId for validation.
  const selectedByGroup = new Map();
  const selections = Array.isArray(selectedCustomizations) ? selectedCustomizations : [];

  if (selectedCustomizations !== undefined && selectedCustomizations !== null && !Array.isArray(selectedCustomizations)) {
    throw createError(`Item at position ${index + 1} selectedCustomizations must be an array`, 400);
  }

  for (const selection of selections) {
    if (!selection || typeof selection !== "object") {
      throw createError(`Item at position ${index + 1} has an invalid customization selection`, 400);
    }

    if (selection.groupId === undefined || selection.groupId === null || selection.groupId === "") {
      throw createError(`Item at position ${index + 1} is missing a customization groupId`, 400);
    }

    const groupId = assertObjectId(selection.groupId, "customization group ID");

    if (selectedByGroup.has(groupId.toString())) {
      throw createError(`Item at position ${index + 1} contains duplicate customization group "${groupId}"`, 400);
    }

    const optionIds = Array.isArray(selection.optionIds) ? selection.optionIds : [];
    if (selection.optionIds !== undefined && selection.optionIds !== null && !Array.isArray(selection.optionIds)) {
      throw createError(`Item at position ${index + 1} optionIds must be an array`, 400);
    }

    // Duplicate option ids within a selection are rejected.
    const seenOptions = new Set();
    for (const optionId of optionIds) {
      if (seenOptions.has(String(optionId))) {
        throw createError(`Item at position ${index + 1} contains duplicate option id`, 400);
      }
      seenOptions.add(String(optionId));
    }

    // Find the group on this specific menu item.
    const group = (menuItem.customizationGroups || []).find(
      (g) => g._id && g._id.toString() === groupId.toString()
    );

    if (!group) {
      throw createError(`Customization group "${groupId}" does not belong to this menu item`, 400);
    }

    if (!group.isActive) {
      throw createError(`Customization group "${group.name}" is inactive`, 400);
    }

    // Resolve each option within the group and validate availability.
    const optionDocs = [];
    for (const optionId of optionIds) {
      const optionObjectId = assertObjectId(optionId, "customization option ID");
      const option = (group.options || []).find(
        (o) => o._id && o._id.toString() === optionObjectId.toString()
      );

      if (!option) {
        throw createError(`Customization option "${optionId}" does not belong to group "${group.name}"`, 400);
      }

      if (!option.isAvailable) {
        throw createError(`Customization option "${option.name}" is unavailable`, 400);
      }

      optionDocs.push(option);
    }

    const count = optionDocs.length;

    // Selection count within min/max (enforces single-max-1 and required minimums).
    if (count < (group.minSelections ?? 0) || count > (group.maxSelections ?? 1)) {
      throw createError(
        `Customization group "${group.name}" requires between ${group.minSelections ?? 0} and ${group.maxSelections ?? 1} selection(s)`
      );
    }

    // Single-selection groups must not contain multiple options.
    if (group.selectionType === "single" && count > 1) {
      throw createError(`Customization group "${group.name}" is single-select and cannot contain multiple options`);
    }

    // Customization price in paise (menu option prices are rupees).
    const customizationPricePaise = optionDocs.reduce(
      (sum, o) => sum + rupeesToPaise(o.additionalPrice || 0),
      0
    );

    const snapshotCustomizations = optionDocs.map((o) => ({
      customizationGroupId: group._id,
      groupName: group.name,
      optionId: o._id,
      optionName: o.name,
      additionalPrice: rupeesToPaise(o.additionalPrice || 0),
    }));

    selectedByGroup.set(groupId.toString(), {
      group,
      optionDocs,
      snapshotCustomizations,
      customizationPricePaise,
    });
  }

  // Ensure every required group on the item has a valid selection.
  for (const group of menuItem.customizationGroups || []) {
    if (group.isRequired && !selectedByGroup.has(group._id.toString())) {
      throw createError(`Required customization group "${group.name}" is missing`, 400);
    }
  }

  // Compute pricing entirely server-side (paise).
  const customizationTotalPaise = [...selectedByGroup.values()].reduce(
    (sum, s) => sum + s.customizationPricePaise,
    0
  );

  const unitPricePaise = basePricePaise + customizationTotalPaise;
  const itemTotalPaise = unitPricePaise * qty;

  return {
    menuItemId: menuItem._id,
    itemName: menuItem.name,
    quantity: qty,
    basePrice: basePricePaise,
    unitPrice: unitPricePaise,
    selectedCustomizations: [...selectedByGroup.values()].flatMap((s) => s.snapshotCustomizations),
    customizationPrice: customizationTotalPaise,
    itemTotal: itemTotalPaise,
    specialInstructions: specialInstructions != null ? String(specialInstructions).trim() || null : null,
  };
};

// CREATE ORDER
export const createOrder = async (restaurantId, createdBy, data = {}) => {
  if (!restaurantId || !mongoose.Types.ObjectId.isValid(restaurantId)) {
    throw createError("Invalid restaurant context", 400);
  }

  if (!createdBy || !mongoose.Types.ObjectId.isValid(createdBy)) {
    throw createError("Invalid creator context", 400);
  }

  const { orderType, customer, deliveryAddress, discountAmount, deliveryCharge, items } = data;

  // Order type validation.
  if (!orderType || !ORDER_TYPE_VALUES.includes(orderType)) {
    throw createError("Invalid order type. Allowed: " + ORDER_TYPE_VALUES.join(", "), 400);
  }

  // Items must be a non-empty array.
  if (!Array.isArray(items) || items.length === 0) {
    throw createError("Order must contain at least one item", 400);
  }

  // Customer information.
  const customerObj = customer && typeof customer === "object" ? customer : {};
  const customerName = customerObj.name != null ? String(customerObj.name).trim() || null : null;
  const customerPhone = customerObj.phone != null ? String(customerObj.phone).trim() || null : null;

  const deliveryAddressValue = deliveryAddress != null ? String(deliveryAddress).trim() || null : null;

  // Order-type specific requirements.
  if (orderType === ORDER_TYPES.DELIVERY) {
    if (!customerPhone) {
      throw createError("Customer phone is required for delivery orders", 400);
    }
    if (!deliveryAddressValue) {
      throw createError("Delivery address is required for delivery orders", 400);
    }
  }

  // Discount (request value is integer paise).
  let discount = discountAmount != null ? Number(discountAmount) : 0;
  if (discountAmount !== undefined && discountAmount !== null && discountAmount !== "") {
    if (Number.isNaN(discount) || !Number.isFinite(discount) || discount < 0) {
      throw createError("Discount amount must be a non-negative number");
    }
    discount = Math.round(discount);
  } else {
    discount = 0;
  }

  // Delivery charge (request value is integer paise; only applied for DELIVERY).
  let delivery = deliveryCharge != null ? Number(deliveryCharge) : 0;
  if (deliveryCharge !== undefined && deliveryCharge !== null && deliveryCharge !== "") {
    if (Number.isNaN(delivery) || !Number.isFinite(delivery) || delivery < 0) {
      throw createError("Delivery charge must be a non-negative number");
    }
    delivery = Math.round(delivery);
  } else {
    delivery = 0;
  }

  // Delivery charge is not applied to dine-in or takeaway orders.
  if (orderType !== ORDER_TYPES.DELIVERY) {
    delivery = 0;
  }

  // Build all item snapshots and compute totals.
  const builtItems = [];
  for (let i = 0; i < items.length; i++) {
    builtItems.push(await buildOrderItem(restaurantId, items[i], i));
  }

  const subtotal = builtItems.reduce((sum, it) => sum + it.itemTotal, 0);

  if (discount > subtotal) {
    throw createError("Discount cannot exceed the order subtotal", 400);
  }

  // Tax from the restaurant's configured tax rate (percentage). No tax by default.
  const restaurant = await Restaurant.findById(restaurantId).select("settings.taxRate").lean();
  if (!restaurant) {
    throw createError("Restaurant not found", 404);
  }

  const taxRate = Number(restaurant.settings?.taxRate ?? 0);
  const taxAmount = taxRate > 0 ? Math.round((subtotal * taxRate) / 100) : 0;

  const totalAmount = subtotal - discount + taxAmount + delivery;

  if (totalAmount < 0) {
    throw createError("Order total cannot be negative", 400);
  }

  // Generate a unique order number (atomic per-restaurant counter).
  const orderNumber = await generateOrderNumber(restaurantId);

  const order = await Order.create({
    restaurantId,
    orderNumber,
    orderType,
    orderStatus: ORDER_STATUSES.PENDING,
    createdBy,
    customerName,
    customerPhone,
    deliveryAddress: deliveryAddressValue,
    orderItems: builtItems,
    subtotal,
    discountAmount: discount,
    taxAmount,
    taxRate,
    deliveryCharge: delivery,
    totalAmount,
    currency: "INR",
    // Initial status history entry (creation). Updates append further entries; no duplication.
    statusHistory: [
      {
        fromStatus: null,
        toStatus: ORDER_STATUSES.PENDING,
        changedBy: createdBy,
        timestamp: new Date(),
        note: "Order created",
      },
    ],
  });

  return order;
};
// CREATE CUSTOMER ORDER (unauthenticated, public)
export const createCustomerOrder = async (restaurant, data = {}) => {
  if (!restaurant || !restaurant._id) {
    throw createError("Invalid restaurant context", 400);
  }

  const {
    customer,
    fulfillmentType,
    deliveryAddress,
    specialInstructions,
    items,
  } = data;

  const orderType = fulfillmentType;
  if (!orderType || !ORDER_TYPE_VALUES.includes(orderType)) {
    throw createError("Invalid fulfillment type. Allowed: " + ORDER_TYPE_VALUES.join(", "), 400);
  }

  const customerObj = customer && typeof customer === "object" ? customer : {};
  const customerName = customerObj.name != null ? String(customerObj.name).trim() : null;
  if (!customerName) {
    throw createError("Customer name is required", 400);
  }

  const customerPhoneRaw = customerObj.phone != null ? String(customerObj.phone).trim() : null;
  const customerPhone = customerPhoneRaw != null ? normalizePhone(customerPhoneRaw) : null;
  if (!customerPhone || !isValidIndianMobile(customerPhone)) {
    throw createError("Invalid customer phone. Provide a 10-digit Indian mobile number.", 400);
  }

  const customerEmail = customerObj.email != null ? String(customerObj.email).trim() : null;
  if (customerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
    throw createError("Invalid email format", 400);
  }

  const deliveryAddressValue = deliveryAddress != null ? String(deliveryAddress).trim() : null;
  const customerSpecialInstructions = specialInstructions != null ? String(specialInstructions).trim() || null : null;

  if (orderType === ORDER_TYPES.DELIVERY) {
    if (!deliveryAddressValue) {
      throw createError("Delivery address is required for delivery orders", 400);
    }
    if (!/\b\d{6}\b/.test(deliveryAddressValue)) {
      throw createError("Delivery address must contain a 6-digit pincode", 400);
    }
  }

  if (!Array.isArray(items) || items.length === 0) {
    throw createError("Order must contain at least one item", 400);
  }

  const builtItems = [];
  for (let i = 0; i < items.length; i++) {
    const rawItem = items[i];
    if (!rawItem || typeof rawItem !== "object") {
      throw createError(`Item at position ${i + 1} is invalid`, 400);
    }
    const qty = Number(rawItem.quantity);
    if (rawItem.quantity === undefined || rawItem.quantity === null || rawItem.quantity === "") {
      throw createError(`Item at position ${i + 1} is missing quantity`, 400);
    }
    if (Number.isNaN(qty) || !Number.isInteger(qty) || qty < 1 || qty > 99) {
      throw createError(`Item at position ${i + 1} quantity must be between 1 and 99`, 400);
    }
    builtItems.push(await buildOrderItem(restaurant._id.toString(), rawItem, i));
  }

  const subtotal = builtItems.reduce((sum, it) => sum + it.itemTotal, 0);

  const restaurantDoc = await Restaurant.findById(restaurant._id).select("settings.taxRate").lean();
  if (!restaurantDoc) {
    throw createError("Restaurant not found", 404);
  }
  const taxRate = Number(restaurantDoc.settings?.taxRate ?? 0);
  const taxAmount = taxRate > 0 ? Math.round((subtotal * taxRate) / 100) : 0;

  const deliveryCharge = 0;

  const totalAmount = subtotal + taxAmount + deliveryCharge;

  if (totalAmount < 0) {
    throw createError("Order total cannot be negative", 400);
  }

  const orderNumber = await generateOrderNumber(restaurant._id.toString());

  const order = await Order.create({
    restaurantId: restaurant._id,
    orderNumber,
    orderType,
    orderStatus: ORDER_STATUSES.PENDING,
    customerName,
    customerPhone,
    customerEmail: customerEmail || null,
    deliveryAddress: deliveryAddressValue,
    specialInstructions: customerSpecialInstructions,
    orderItems: builtItems,
    subtotal,
    discountAmount: 0,
    taxAmount,
    taxRate,
    deliveryCharge,
    totalAmount,
    currency: "INR",
    statusHistory: [
      {
        fromStatus: null,
        toStatus: ORDER_STATUSES.PENDING,
        changedBy: null,
        timestamp: new Date(),
        note: "Order placed via customer portal",
      },
    ],
  });

  return order;
};

