import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

const API = "http://localhost:5000/api";

const api = {
  async post(path, body) {
    const res = await fetch(`${API}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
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

const cleanupIds = { orders: [], menuItems: [], restaurants: [] };

async function main() {
  await mongoose.connect(process.env.MONGO_URI);
  const { Restaurant, MenuItem, Order } = await import("../src/models/index.js");

  const mainRest = await Restaurant.findOne({ slug: "pizzaos-varanasi" });
  if (!mainRest) { console.error("No main restaurant"); process.exit(1); }
  const mainId = mainRest._id.toString();

  // Second restaurant for cross-restaurant test (find-or-create to be idempotent).
  let otherRest = await Restaurant.findOne({ slug: "other-test-restaurant" });
  if (!otherRest) {
    otherRest = await Restaurant.create({
      name: "Other Test Restaurant",
      slug: "other-test-restaurant",
      phone: "9999999999",
      isActive: true,
      address: { street: "1 Main St", city: "City", state: "State", postalCode: "110001", country: "India" },
    });
  }
  if (!cleanupIds.restaurants.includes(otherRest._id.toString())) {
    cleanupIds.restaurants.push(otherRest._id.toString());
  }

  // Category for menu items (find-or-create to be idempotent across runs).
  let category = await mongoose.model("MenuCategory").findOne({ restaurantId: mainId, name: "Test Category" });
  if (!category) {
    const { createCategory } = await import("../src/services/categoryService.js");
    category = await createCategory(mainId, { name: "Test Category", displayOrder: 1 });
  }
  const categoryId = category._id.toString();

  // Menu item with customizations: Size (single, required) + Toppings (multi, optional).
  const createdItem = await MenuItem.create({
    restaurantId: mainId,
    categoryId,
    name: "ZZ Public Pizza",
    description: "test",
    price: 200,
    foodType: "VEG",
    isActive: true,
    isAvailable: true,
  });
  cleanupIds.menuItems.push(createdItem._id.toString());

  const { createCustomizationGroup } = await import("../src/services/customizationService.js");
  const sizeGroup = await createCustomizationGroup(mainId, createdItem._id.toString(), {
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
  const toppingsGroup = await createCustomizationGroup(mainId, createdItem._id.toString(), {
    name: "Toppings",
    selectionType: "multiple",
    isRequired: false,
    minSelections: 0,
    maxSelections: 2,
    options: [
      { name: "Cheese Burst", additionalPrice: 50 },
      { name: "Olives", additionalPrice: 20, isAvailable: false },
    ],
  });

  const sizeGroupId = sizeGroup._id.toString();
  const toppingsGroupId = toppingsGroup._id.toString();
  const largeOptionId = sizeGroup.options.find(o => o.name === "Large")._id.toString();
  const regularOptionId = sizeGroup.options.find(o => o.name === "Regular")._id.toString();
  const cheeseBurstId = toppingsGroup.options.find(o => o.name === "Cheese Burst")._id.toString();
  const olivesId = toppingsGroup.options.find(o => o.name === "Olives")._id.toString();

  // Cross-restaurant menu item.
  let otherCategory = await mongoose.model("MenuCategory").findOne({ restaurantId: otherRest._id.toString(), name: "Other Category" });
  if (!otherCategory) {
    otherCategory = await mongoose.model("MenuCategory").create({
      restaurantId: otherRest._id.toString(),
      name: "Other Category",
      displayOrder: 1,
    });
  }
  const otherItem = await MenuItem.create({
    restaurantId: otherRest._id.toString(),
    categoryId: otherCategory._id.toString(),
    name: "Other Item",
    price: 100,
    foodType: "VEG",
    isActive: true,
    isAvailable: true,
  });

  // Set tax rate on main restaurant for tax test.
  await Restaurant.findByIdAndUpdate(mainId, { "settings.taxRate": 10 });

  const base = (item) => item.orderItems[0];

  // ===== T1: Successful DINE_IN with customizations =====
  // base 200₹=20000, Large +50₹=5000, Cheese Burst +50₹=5000. Unit=30000. Qty 2 => 60000.
  const r1 = await api.post("/public/orders", {
    restaurantSlug: "pizzaos-varanasi",
    customer: { name: "Rahul", phone: "9876543210", email: "rahul@example.com" },
    fulfillmentType: "DINE_IN",
    specialInstructions: "Less spicy",
    items: [{
      menuItemId: createdItem._id.toString(),
      quantity: 2,
      selectedCustomizations: [
        { groupId: sizeGroupId, optionIds: [largeOptionId] },
        { groupId: toppingsGroupId, optionIds: [cheeseBurstId] },
      ],
      specialInstructions: "Extra cheese",
    }],
  });
  check("T1 dine-in with customizations created (201)", r1.status === 201, `got ${r1.status}: ${r1.data?.message}`);
  const o1 = r1.data.order;
  check("T1 basePrice paise = 20000", base(o1).basePrice === 20000, `got ${base(o1).basePrice}`);
  check("T1 customizationPrice paise = 10000", base(o1).customizationPrice === 10000, `got ${base(o1).customizationPrice}`);
  check("T1 unitPrice = 30000", base(o1).unitPrice === 30000, `got ${base(o1).unitPrice}`);
  check("T1 itemTotal = 60000", base(o1).itemTotal === 60000, `got ${base(o1).itemTotal}`);
  check("T1 subtotal = 60000", o1.subtotal === 60000, `got ${o1.subtotal}`);
  check("T1 total = 60000 (taxRate 10 => 6000 tax)", o1.totalAmount === 66000, `got ${o1.totalAmount}`);
  check("T1 taxAmount = 6000", o1.taxAmount === 6000, `got ${o1.taxAmount}`);
  check("T1 status PENDING", o1.orderStatus === "PENDING");
  check("T1 snapshot customizations stored", base(o1).selectedCustomizations.length === 2);
  check("T1 orderNumber format", /^ORD-\d{6}$/.test(o1.orderNumber), o1.orderNumber);
  check("T1 customer email stored", o1.customerEmail === "rahul@example.com");
  check("T1 special instructions stored", o1.specialInstructions === "Less spicy");
  cleanupIds.orders.push(o1._id.toString());

  // ===== T2: TAKEAWAY order =====
  const r2 = await api.post("/public/orders", {
    restaurantSlug: "pizzaos-varanasi",
    customer: { name: "Sita", phone: "9123456789" },
    fulfillmentType: "TAKEAWAY",
    items: [{ menuItemId: createdItem._id.toString(), quantity: 1, selectedCustomizations: [{ groupId: sizeGroupId, optionIds: [regularOptionId] }] }],
  });
  check("T2 takeaway created (201)", r2.status === 201, `got ${r2.status}: ${r2.data?.message}`);
  check("T2 itemTotal = 20000", r2.data.order.orderItems[0].itemTotal === 20000);
  check("T2 deliveryCharge = 0", r2.data.order.deliveryCharge === 0);
  cleanupIds.orders.push(r2.data.order._id.toString());

  // ===== T3: DELIVERY order with address + pincode =====
  const r3 = await api.post("/public/orders", {
    restaurantSlug: "pizzaos-varanasi",
    customer: { name: "Amit", phone: "9988776655" },
    fulfillmentType: "DELIVERY",
    deliveryAddress: "123 Test Street, Mumbai 400001",
    items: [{ menuItemId: createdItem._id.toString(), quantity: 1, selectedCustomizations: [{ groupId: sizeGroupId, optionIds: [regularOptionId] }] }],
  });
  check("T3 delivery created (201)", r3.status === 201, `got ${r3.status}: ${r3.data?.message}`);
  check("T3 deliveryAddress stored", r3.data.order.deliveryAddress === "123 Test Street, Mumbai 400001");
  cleanupIds.orders.push(r3.data.order._id.toString());

  // ===== T4: Server-side price calculation ignores client prices =====
  const r4 = await api.post("/public/orders", {
    restaurantSlug: "pizzaos-varanasi",
    customer: { name: "Joe", phone: "9000000000" },
    fulfillmentType: "DINE_IN",
    items: [{ menuItemId: createdItem._id.toString(), quantity: 1, selectedCustomizations: [{ groupId: sizeGroupId, optionIds: [regularOptionId] }], basePrice: 1, unitPrice: 1, itemTotal: 1, customizationPrice: 1 }],
  });
  check("T4 ignores frontend prices (201)", r4.status === 201);
  check("T4 basePrice recomputed = 20000", r4.data.order.orderItems[0].basePrice === 20000, `got ${r4.data.order.orderItems[0].basePrice}`);
  check("T4 itemTotal recomputed = 20000", r4.data.order.orderItems[0].itemTotal === 20000);
  cleanupIds.orders.push(r4.data.order._id.toString());

  // ===== T5: Tax applied from restaurant tax rate =====
  // covered in T1 (taxAmount 6000, total 66000). Separate check for takeaway with tax.
  const r5 = await api.post("/public/orders", {
    restaurantSlug: "pizzaos-varanasi",
    customer: { name: "Tax", phone: "9011223344" },
    fulfillmentType: "TAKEAWAY",
    items: [{ menuItemId: createdItem._id.toString(), quantity: 1, selectedCustomizations: [{ groupId: sizeGroupId, optionIds: [regularOptionId] }] }],
  });
  check("T5 tax applied (201)", r5.status === 201);
  check("T5 taxAmount = 2000 (10% of 20000)", r5.data.order.taxAmount === 2000, `got ${r5.data.order.taxAmount}`);
  check("T5 total = 22000", r5.data.order.totalAmount === 22000, `got ${r5.data.order.totalAmount}`);
  cleanupIds.orders.push(r5.data.order._id.toString());

  // ===== T6: Status PENDING =====
  check("T6 status PENDING", o1.orderStatus === "PENDING");

  // ===== T7: Order number format =====
  check("T7 orderNumber format ORD-XXXXXX", /^ORD-\d{6}$/.test(o1.orderNumber), o1.orderNumber);

  // ===== T8: Snapshot stores item name, unit price, item total =====
  check("T8 snapshot itemName", base(o1).itemName === "ZZ Public Pizza");
  check("T8 snapshot unitPrice = 30000", base(o1).unitPrice === 30000);
  check("T8 snapshot itemTotal = 60000", base(o1).itemTotal === 60000);

  // ===== Validation errors =====
  const expectError = async (name, payload, status) => {
    const res = await api.post("/public/orders", payload);
    check(name, res.status === status, `got ${res.status}: ${res.data?.message}`);
  };

  // ===== T9: Empty cart rejected =====
  await expectError("T9 empty cart rejected", { restaurantSlug: "pizzaos-varanasi", customer: { name: "X", phone: "9876543210" }, fulfillmentType: "DINE_IN", items: [] }, 400);

  // ===== T10: Invalid menu item ID rejected =====
  await expectError("T10 invalid menu item id rejected", { restaurantSlug: "pizzaos-varanasi", customer: { name: "X", phone: "9876543210" }, fulfillmentType: "DINE_IN", items: [{ menuItemId: "badid", quantity: 1 }] }, 400);

  // ===== T11: Nonexistent menu item rejected =====
  await expectError("T11 nonexistent menu item rejected", { restaurantSlug: "pizzaos-varanasi", customer: { name: "X", phone: "9876543210" }, fulfillmentType: "DINE_IN", items: [{ menuItemId: new mongoose.Types.ObjectId(), quantity: 1 }] }, 404);

  // ===== T12: Cross-restaurant item rejected =====
  await expectError("T12 cross-restaurant item rejected", { restaurantSlug: "pizzaos-varanasi", customer: { name: "X", phone: "9876543210" }, fulfillmentType: "DINE_IN", items: [{ menuItemId: otherItem._id.toString(), quantity: 1 }] }, 404);

  // ===== T13: Quantity 0 rejected =====
  await expectError("T13 quantity 0 rejected", { restaurantSlug: "pizzaos-varanasi", customer: { name: "X", phone: "9876543210" }, fulfillmentType: "DINE_IN", items: [{ menuItemId: createdItem._id.toString(), quantity: 0 }] }, 400);

  // ===== T14: Quantity 100 rejected (>99) =====
  await expectError("T14 quantity 100 rejected", { restaurantSlug: "pizzaos-varanasi", customer: { name: "X", phone: "9876543210" }, fulfillmentType: "DINE_IN", items: [{ menuItemId: createdItem._id.toString(), quantity: 100 }] }, 400);

  // ===== T15: Invalid phone rejected =====
  await expectError("T15 invalid phone rejected", { restaurantSlug: "pizzaos-varanasi", customer: { name: "X", phone: "123" }, fulfillmentType: "DINE_IN", items: [{ menuItemId: createdItem._id.toString(), quantity: 1 }] }, 400);

  // ===== T16: Invalid email rejected =====
  await expectError("T16 invalid email rejected", { restaurantSlug: "pizzaos-varanasi", customer: { name: "X", phone: "9876543210", email: "not-an-email" }, fulfillmentType: "DINE_IN", items: [{ menuItemId: createdItem._id.toString(), quantity: 1 }] }, 400);

  // ===== T17: Missing required customization group rejected =====
  await expectError("T17 missing required group rejected", { restaurantSlug: "pizzaos-varanasi", customer: { name: "X", phone: "9876543210" }, fulfillmentType: "DINE_IN", items: [{ menuItemId: createdItem._id.toString(), quantity: 1, selectedCustomizations: [{ groupId: toppingsGroupId, optionIds: [cheeseBurstId] }] }] }, 400);

  // ===== T18: Unavailable option rejected =====
  await expectError("T18 unavailable option rejected", { restaurantSlug: "pizzaos-varanasi", customer: { name: "X", phone: "9876543210" }, fulfillmentType: "DINE_IN", items: [{ menuItemId: createdItem._id.toString(), quantity: 1, selectedCustomizations: [{ groupId: toppingsGroupId, optionIds: [olivesId] }] }] }, 400);

  // ===== T19: Delivery missing address rejected =====
  await expectError("T19 delivery missing address rejected", { restaurantSlug: "pizzaos-varanasi", customer: { name: "X", phone: "9876543210" }, fulfillmentType: "DELIVERY", items: [{ menuItemId: createdItem._id.toString(), quantity: 1 }] }, 400);

  // ===== T20: Delivery address missing pincode rejected =====
  await expectError("T20 delivery missing pincode rejected", { restaurantSlug: "pizzaos-varanasi", customer: { name: "X", phone: "9876543210" }, fulfillmentType: "DELIVERY", deliveryAddress: "No pincode here", items: [{ menuItemId: createdItem._id.toString(), quantity: 1 }] }, 400);

  // ===== T21: Snapshot immutability after menu price update =====
  const before = { base: base(o1).basePrice, itemTotal: base(o1).itemTotal, subtotal: o1.subtotal };
  await MenuItem.findByIdAndUpdate(createdItem._id, { price: 999 });
  const fetched = await Order.findById(o1._id).lean();
  check("T21 snapshot basePrice unchanged after menu price update", fetched.orderItems[0].basePrice === before.base, `was ${before.base} now ${fetched.orderItems[0].basePrice}`);
  check("T21 snapshot itemTotal unchanged", fetched.orderItems[0].itemTotal === before.itemTotal);
  check("T21 snapshot subtotal unchanged", fetched.subtotal === before.subtotal);
  await MenuItem.findByIdAndUpdate(createdItem._id, { price: 200 });

  // ===== T22: Customer email optional; stored when provided =====
  check("T22 email stored when provided", o1.customerEmail === "rahul@example.com");
  const r22 = await api.post("/public/orders", {
    restaurantSlug: "pizzaos-varanasi",
    customer: { name: "NoEmail", phone: "9000000001" },
    fulfillmentType: "DINE_IN",
    items: [{ menuItemId: createdItem._id.toString(), quantity: 1, selectedCustomizations: [{ groupId: sizeGroupId, optionIds: [regularOptionId] }] }],
  });
  check("T22 order without email created (201)", r22.status === 201, `got ${r22.status}: ${r22.data?.message}`);
  check("T22 email null when not provided", r22.data.order.customerEmail === null);
  cleanupIds.orders.push(r22.data.order._id.toString());

  // Reset tax rate.
  await Restaurant.findByIdAndUpdate(mainId, { "settings.taxRate": 0 });

  // Cleanup.
  await Order.deleteMany({ _id: { $in: cleanupIds.orders } });
  await MenuItem.deleteMany({ _id: { $in: cleanupIds.menuItems } });
  await Restaurant.deleteMany({ _id: { $in: cleanupIds.restaurants } });

  console.log(`\nResults: ${passed} passed, ${failed} failed.`);
  await mongoose.disconnect();
  process.exit(failed > 0 ? 1 : 0);
}

main().catch(e => { console.error("TEST ERROR:", e.message); process.exit(1); });
