import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

import Order from "../src/models/Order.js";
import Sequence from "../src/models/Sequence.js";
import { Restaurant, User } from "../src/models/index.js";
import { generateOrderNumber } from "../src/services/orderService.js";
import { ORDER_TYPES, ORDER_STATUSES } from "../src/constants/orderConstants.js";

const MONGO_URI = process.env.MONGO_URI;
await mongoose.connect(MONGO_URI);
console.log("DB:", mongoose.connection.name);

const restaurant = await Restaurant.findOne();
const user = await User.findOne();
if (!restaurant || !user) {
  console.error("No restaurant/user found. Aborting.");
  await mongoose.disconnect();
  process.exit(1);
}
console.log("Restaurant:", restaurant._id.toString(), "User:", user._id.toString());

let passed = 0;
let failed = 0;
const check = (name, condition, detail = "") => {
  if (condition) {
    passed++;
    console.log(`PASS: ${name} ${detail}`);
  } else {
    failed++;
    console.log(`FAIL: ${name} ${detail}`);
  }
};

// Test 1: generate order numbers (unique, sequential)
const n1 = await generateOrderNumber(restaurant._id);
const n2 = await generateOrderNumber(restaurant._id);
check("order numbers unique", n1 !== n2, `(${n1}, ${n2})`);
check("order number format", /^ORD-\d{6}$/.test(n1), n1);

const createdOrderIds = [];

// Test 2: create a valid order
const item = {
  menuItemId: new mongoose.Types.ObjectId(),
  itemName: "Test Pizza",
  quantity: 2,
  basePrice: 20000,
  unitPrice: 20000,
  selectedCustomizations: [],
  customizationPrice: 0,
  itemTotal: 40000,
  specialInstructions: "no onions",
};
const order = await Order.create({
  restaurantId: restaurant._id,
  orderNumber: n1,
  orderType: ORDER_TYPES.DINE_IN,
  orderStatus: ORDER_STATUSES.PENDING,
  createdBy: user._id,
  customerName: "Test Customer",
  customerPhone: "9876543210",
  orderItems: [item],
  subtotal: 40000,
  taxAmount: 0,
  deliveryCharge: 0,
  discountAmount: 0,
  totalAmount: 40000,
});
check("valid order created", Boolean(order._id), `status=${order.orderStatus} total=${order.totalAmount}`);
createdOrderIds.push(order._id);

// Test 3: invalid order type
try {
  await Order.create({ restaurantId: restaurant._id, orderNumber: "ORD-AAAAAAAA", orderType: "INVALID", createdBy: user._id, orderItems: [] });
  check("invalid order type rejected", false);
} catch (e) {
  check("invalid order type rejected", true, e.message.substring(0, 50));
}

// Test 4: invalid status
try {
  await Order.create({ restaurantId: restaurant._id, orderNumber: "ORD-BBBBBBBB", orderType: ORDER_TYPES.DINE_IN, orderStatus: "INVALID", createdBy: user._id, orderItems: [] });
  check("invalid status rejected", false);
} catch (e) {
  check("invalid status rejected", true, e.message.substring(0, 50));
}

// Test 5: quantity 0 (min 1)
try {
  await Order.create({ restaurantId: restaurant._id, orderNumber: "ORD-CCCCCC", orderType: ORDER_TYPES.DINE_IN, createdBy: user._id, orderItems: [{ ...item, quantity: 0 }] });
  check("zero quantity rejected", false);
} catch (e) {
  check("zero quantity rejected", true, e.message.substring(0, 50));
}

// Test 6: missing restaurant
try {
  await Order.create({ orderNumber: "ORD-DDDDDDDD", orderType: ORDER_TYPES.DINE_IN, createdBy: user._id, orderItems: [] });
  check("missing restaurant rejected", false);
} catch (e) {
  check("missing restaurant rejected", true, e.message.substring(0, 50));
}

// Test 7: duplicate order number per restaurant
try {
  await Order.create({ restaurantId: restaurant._id, orderNumber: n1, orderType: ORDER_TYPES.DINE_IN, createdBy: user._id, orderItems: [] });
  check("duplicate order number rejected", false);
} catch (e) {
  check("duplicate order number rejected", true, e.message.substring(0, 50));
}

// Test 8: same order number allowed in different restaurants (per-restaurant uniqueness)
const otherRestaurant = await Restaurant.findOne({ _id: { $ne: restaurant._id } });
if (otherRestaurant) {
  const on = await generateOrderNumber(otherRestaurant._id);
  try {
    const otherOrder = await Order.create({ restaurantId: otherRestaurant._id, orderNumber: n1, orderType: ORDER_TYPES.DINE_IN, createdBy: user._id, orderItems: [] });
    createdOrderIds.push(otherOrder._id);
    check("per-restaurant uniqueness (same num other restaurant allowed)", true);
  } catch (e) {
    check("per-restaurant uniqueness (same num other restaurant allowed)", false, e.message.substring(0, 50));
  }
} else {
  console.log("SKIP: no second restaurant for per-restaurant uniqueness test");
}

// Cleanup only the specific test orders created (never touch existing data)
if (createdOrderIds.length > 0) {
  await Order.deleteMany({ _id: { $in: createdOrderIds } });
}
console.log("Test data cleaned up.");
await mongoose.disconnect();

console.log(`\nResults: ${passed} passed, ${failed} failed.`);
process.exit(failed > 0 ? 1 : 0);
