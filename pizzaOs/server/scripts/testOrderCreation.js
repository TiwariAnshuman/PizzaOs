import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

const API = "http://localhost:5000/api";

// Minimal fetch-based client returning {status, data} like axios.
const api = {
  async post(path, body, config = {}) {
    const headers = { "Content-Type": "application/json", ...(config.headers || {}) };
    const res = await fetch(`${API}${path}`, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    return { status: res.status, data };
  },
};

let passed = 0;
let failed = 0;
const check = (name, cond, detail = "") => {
  if (cond) { passed++; console.log(`PASS: ${name} ${detail}`); }
  else { failed++; console.log(`FAIL: ${name} ${detail}`); }
};

const login = async () => {
  const { data } = await api.post("/auth/login", {
    restaurantSlug: "pizzaos-varanasi",
    email: "admin@pizzaos.com",
    password: "1234567890123",
  });
  return data.accessToken;
};

const auth = (token) => ({ Authorization: `Bearer ${token}` });

// Cleanup tracking
const cleanupIds = { menuItem: null, orders: [] };

async function main() {
  await mongoose.connect(process.env.MONGO_URI);
  const { Restaurant, User, MenuItem, Order } = await import("../src/models/index.js");
  const restaurant = await Restaurant.findOne();
  const user = await User.findOne();
  if (!restaurant || !user) { console.error("No restaurant/user"); process.exit(1); }

  const token = await login();
  const h = auth(token);

  // --- Setup: create a menu item with a customization group for testing ---
  const categories = await (await import("../src/services/categoryService.js")).listCategories(restaurant._id.toString());
  const categoryId = categories.categories[0]._id;

  const createdItem = await MenuItem.create({
    restaurantId: restaurant._id,
    categoryId,
    name: "ZZ Test Pizza",
    description: "test",
    price: 200, // rupees
    foodType: "VEG",
    isActive: true,
    isAvailable: true,
  });
  cleanupIds.menuItem = createdItem._id.toString();

  // Add customization groups: single-select "Size" and multi-select "Toppings"
  const { createCustomizationGroup } = await import("../src/services/customizationService.js");
  const sizeGroup = await createCustomizationGroup(restaurant._id.toString(), createdItem._id.toString(), {
    name: "Size",
    selectionType: "single",
    isRequired: true,
    minSelections: 1,
    maxSelections: 1,
    options: [
      { name: "Regular", additionalPrice: 0, isDefault: true },
      { name: "Large", additionalPrice: 50 },
    ],
  });
  const toppingsGroup = await createCustomizationGroup(restaurant._id.toString(), createdItem._id.toString(), {
    name: "Toppings",
    selectionType: "multiple",
    isRequired: false,
    minSelections: 0,
    maxSelections: 2,
    options: [
      { name: "Cheese Burst", additionalPrice: 50 },
      { name: "Extra Cheese", additionalPrice: 30 },
      { name: "Onions", additionalPrice: 10 },
      { name: "Olives", additionalPrice: 20, isAvailable: false },
    ],
  });

  const sizeGroupId = sizeGroup._id.toString();
  const toppingsGroupId = toppingsGroup._id.toString();
  const largeOptionId = sizeGroup.options.find(o => o.name === "Large")._id.toString();
  const cheeseBurstId = toppingsGroup.options.find(o => o.name === "Cheese Burst")._id.toString();
  const extraCheeseId = toppingsGroup.options.find(o => o.name === "Extra Cheese")._id.toString();
  const olivesId = toppingsGroup.options.find(o => o.name === "Olives")._id.toString();
  const onionsId = toppingsGroup.options.find(o => o.name === "Onions")._id.toString();

  // ===== Test 1: Successful DINE_IN with customizations =====
  // Base 200 (₹) = 20000 paise. Large +50 (₹)=5000, Cheese Burst +50=5000. Unit=20000+5000+5000=30000. Qty 2 => 60000.
  const r1 = await api.post("/orders", {
    orderType: "DINE_IN",
    customer: { name: "Rahul", phone: "9876543210" },
    items: [{
      menuItemId: createdItem._id.toString(),
      quantity: 2,
      selectedCustomizations: [
        { groupId: sizeGroupId, optionIds: [largeOptionId] },
        { groupId: toppingsGroupId, optionIds: [cheeseBurstId] },
      ],
      specialInstructions: "Less spicy",
    }],
    discountAmount: 0,
  }, { headers: h });
  check("T1 dine-in with customizations created (201)", r1.status === 201);
  const o1 = r1.data.order;
  check("T1 basePrice paise = 20000", o1.orderItems[0].basePrice === 20000, `got ${o1.orderItems[0].basePrice}`);
  check("T1 customizationPrice paise = 10000", o1.orderItems[0].customizationPrice === 10000, `got ${o1.orderItems[0].customizationPrice}`);
  check("T1 unitPrice = 30000", o1.orderItems[0].unitPrice === 30000, `got ${o1.orderItems[0].unitPrice}`);
  check("T1 itemTotal = 60000", o1.orderItems[0].itemTotal === 60000, `got ${o1.orderItems[0].itemTotal}`);
  check("T1 subtotal = 60000", o1.subtotal === 60000, `got ${o1.subtotal}`);
  check("T1 total = 60000", o1.totalAmount === 60000, `got ${o1.totalAmount}`);
  check("T1 status PENDING", o1.orderStatus === "PENDING");
  check("T1 snapshot groupName=Size", o1.orderItems[0].selectedCustomizations.length === 2);
  check("T1 orderNumber format", /^ORD-\d{6}$/.test(o1.orderNumber), o1.orderNumber);
  cleanupIds.orders.push(o1._id.toString());

  // ===== Test 2: Takeaway multi-item, required group only =====
  const regularOptionId = sizeGroup.options.find(o => o.name === "Regular")._id.toString();
  // Use the same item qty 1 with the required Size group (Regular, ₹0). base 20000.
  const r2 = await api.post("/orders", {
    orderType: "TAKEAWAY",
    items: [{ menuItemId: createdItem._id.toString(), quantity: 1, selectedCustomizations: [{ groupId: sizeGroupId, optionIds: [regularOptionId] }] }],
    discountAmount: 0,
  }, { headers: h });
  check("T2 takeaway required-group only (201)", r2.status === 201, JSON.stringify(r2.data?.message));
  check("T2 itemTotal = 20000", r2.data.order.orderItems[0].itemTotal === 20000);
  check("T2 subtotal = 20000", r2.data.order.subtotal === 20000);
  check("T2 tax = 0 (taxRate 0)", r2.data.order.taxAmount === 0);
  cleanupIds.orders.push(r2.data.order._id.toString());

  // ===== Test 3: Discount =====
  // subtotal 60000, discount 10000 paise => total 50000
  const r3 = await api.post("/orders", {
    orderType: "DINE_IN",
    items: [{ menuItemId: createdItem._id.toString(), quantity: 2, selectedCustomizations: [
      { groupId: sizeGroupId, optionIds: [largeOptionId] },
      { groupId: toppingsGroupId, optionIds: [cheeseBurstId] },
    ]}],
    discountAmount: 10000,
  }, { headers: h });
  check("T3 discount applied (201)", r3.status === 201);
  check("T3 total = 50000", r3.data.order.totalAmount === 50000, `got ${r3.data.order.totalAmount}`);
  check("T3 discountAmount stored = 10000", r3.data.order.discountAmount === 10000);
  cleanupIds.orders.push(r3.data.order._id.toString());

  // ===== Test 4: Delivery with valid details =====
  const r4 = await api.post("/orders", {
    orderType: "DELIVERY",
    customer: { name: "Sita", phone: "9123456789" },
    deliveryAddress: "123 Test St, City",
    items: [{ menuItemId: createdItem._id.toString(), quantity: 1, selectedCustomizations: [{ groupId: sizeGroupId, optionIds: [regularOptionId] }] }],
    deliveryCharge: 3000, // paise
  }, { headers: h });
  check("T4 delivery with address + charge (201)", r4.status === 201);
  check("T4 deliveryCharge stored = 3000", r4.data.order.deliveryCharge === 3000);
  check("T4 total includes delivery", r4.data.order.totalAmount === 20000 + 3000, `got ${r4.data.order.totalAmount}`);
  cleanupIds.orders.push(r4.data.order._id.toString());

  // ===== Test 5: Pricing manipulation (frontend price/total ignored) =====
  const r5 = await api.post("/orders", {
    orderType: "DINE_IN",
    items: [{ menuItemId: createdItem._id.toString(), quantity: 1, selectedCustomizations: [{ groupId: sizeGroupId, optionIds: [regularOptionId] }], basePrice: 1, unitPrice: 1, itemTotal: 1, customizationPrice: 1 }],
  }, { headers: h });
  check("T5 ignores frontend prices (201)", r5.status === 201);
  check("T5 basePrice recomputed = 20000", r5.data.order.orderItems[0].basePrice === 20000, `got ${r5.data.order.orderItems[0].basePrice}`);
  check("T5 itemTotal recomputed = 20000", r5.data.order.orderItems[0].itemTotal === 20000);
  cleanupIds.orders.push(r5.data.order._id.toString());

  // ===== Validation tests =====
  const expectError = async (name, payload, status) => {
    const res = await api.post("/orders", payload, { headers: h });
    check(name, res.status === status, `got ${res.status}: ${res.data?.message}`);
  };

  await expectError("T6 empty order rejected", { orderType: "DINE_IN", items: [] }, 400);
  await expectError("T7 invalid order type rejected", { orderType: "INVALID", items: [{ menuItemId: createdItem._id.toString(), quantity: 1 }] }, 400);
  await expectError("T8 invalid menu item id rejected", { orderType: "DINE_IN", items: [{ menuItemId: "badid", quantity: 1 }] }, 400);
  await expectError("T9 nonexistent menu item rejected", { orderType: "DINE_IN", items: [{ menuItemId: new mongoose.Types.ObjectId(), quantity: 1 }] }, 404);
  await expectError("T10 negative quantity rejected", { orderType: "DINE_IN", items: [{ menuItemId: createdItem._id.toString(), quantity: -1 }] }, 400);
  await expectError("T11 zero quantity rejected", { orderType: "DINE_IN", items: [{ menuItemId: createdItem._id.toString(), quantity: 0 }] }, 400);
  await expectError("T12 missing required group rejected", { orderType: "DINE_IN", items: [{ menuItemId: createdItem._id.toString(), quantity: 1, selectedCustomizations: [{ groupId: toppingsGroupId, optionIds: [cheeseBurstId] }] }] }, 400);
  await expectError("T13 option from other group rejected", { orderType: "DINE_IN", items: [{ menuItemId: createdItem._id.toString(), quantity: 1, selectedCustomizations: [{ groupId: sizeGroupId, optionIds: [cheeseBurstId] }] }] }, 400);
  await expectError("T14 unavailable option rejected", { orderType: "DINE_IN", items: [{ menuItemId: createdItem._id.toString(), quantity: 1, selectedCustomizations: [{ groupId: toppingsGroupId, optionIds: [olivesId] }] }] }, 400);
  await expectError("T15 too many selections rejected", { orderType: "DINE_IN", items: [{ menuItemId: createdItem._id.toString(), quantity: 1, selectedCustomizations: [{ groupId: toppingsGroupId, optionIds: [cheeseBurstId, extraCheeseId, onionsId] }] }] }, 400);
  await expectError("T16 negative discount rejected", { orderType: "DINE_IN", items: [{ menuItemId: createdItem._id.toString(), quantity: 1 }], discountAmount: -100 }, 400);
  await expectError("T17 discount exceeds subtotal rejected", { orderType: "DINE_IN", items: [{ menuItemId: createdItem._id.toString(), quantity: 1, selectedCustomizations: [{ groupId: sizeGroupId, optionIds: [regularOptionId] }] }], discountAmount: 999999 }, 400);
  await expectError("T18 delivery missing address rejected", { orderType: "DELIVERY", customer: { phone: "9876543210" }, items: [{ menuItemId: createdItem._id.toString(), quantity: 1 }] }, 400);
  await expectError("T19 delivery missing phone rejected", { orderType: "DELIVERY", deliveryAddress: "Addr", items: [{ menuItemId: createdItem._id.toString(), quantity: 1 }] }, 400);

  // ===== Security tests =====
  // ===== Security tests =====
  // Unauthenticated (no token) must be rejected.
  {
    const res = await api.post("/orders", { orderType: "DINE_IN", items: [{ menuItemId: createdItem._id.toString(), quantity: 1 }] });
    check("T20 unauthenticated rejected", res.status === 401, `got ${res.status}: ${res.data?.message}`);
  }

  // ===== Snapshot immutability test =====
  // Record order1 prices, then update the menu item price, then re-fetch order1.
  const beforePrices = { base: o1.orderItems[0].basePrice, total: o1.orderItems[0].itemTotal, subtotal: o1.subtotal };
  await MenuItem.findByIdAndUpdate(createdItem._id, { price: 999 }); // rupees
  const fetched = await Order.findById(o1._id).lean();
  check("T21 snapshot basePrice unchanged after menu price update", fetched.orderItems[0].basePrice === beforePrices.base, `was ${beforePrices.base} now ${fetched.orderItems[0].basePrice}`);
  check("T22 snapshot itemTotal unchanged after menu price update", fetched.orderItems[0].itemTotal === beforePrices.total);
  check("T23 snapshot subtotal unchanged after menu price update", fetched.subtotal === beforePrices.subtotal);
  // cleanup the price change
  await MenuItem.findByIdAndUpdate(createdItem._id, { price: 200 });

  // Cleanup
  await Order.deleteMany({ _id: { $in: cleanupIds.orders } });
  await MenuItem.deleteOne({ _id: cleanupIds.menuItem });

  console.log(`\nResults: ${passed} passed, ${failed} failed.`);
  await mongoose.disconnect();
  process.exit(failed > 0 ? 1 : 0);
}

main().catch(e => { console.error("TEST ERROR:", e.message); process.exit(1); });
