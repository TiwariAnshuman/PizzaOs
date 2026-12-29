import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

import Order from "../src/models/Order.js";
import Restaurant from "../src/models/Restaurant.js";
import User from "../src/models/User.js";
import MenuItem from "../src/models/MenuItem.js";
import {
  createOrder,
  createCustomerOrder,
} from "../src/services/orderService.js";
import { createCustomizationGroup } from "../src/services/customizationService.js";
import { ORDER_TYPES, ORDER_STATUSES } from "../src/constants/orderConstants.js";

const MONGO_URI = process.env.MONGO_URI;
await mongoose.connect(MONGO_URI);
console.log("DB:", mongoose.connection.name);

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

const cleanup = {
  orders: [],
  menuItems: [],
  restaurants: [],
  users: [],
};

const restaurantName = "Pricing Snapshot Test Restaurant";
const restaurantSlug = `pricing-snapshot-${Date.now()}`;

let restaurant, adminUser, categoryId, item, sizeGroupId, toppingsGroupId,
  largeOptionId, regularOptionId, cheeseBurstId, olivesId, inactiveGroupId;

async function seed() {
  restaurant = await Restaurant.create({
    name: restaurantName,
    slug: restaurantSlug,
    phone: "9000000000",
    address: {
      street: "1 Test St", city: "Test City", state: "TS", postalCode: "110001",
      country: "India",
    },
    settings: { taxRate: 10, currency: "INR" },
    isActive: true,
  });
  cleanup.restaurants.push(restaurant._id.toString());
  const rid = restaurant._id.toString();

  adminUser = await User.create({
    name: "Pricing Admin",
    email: `pricing-admin-${Date.now()}@test.local`,
    password: "password12345678",
    role: "admin",
    restaurantId: rid,
    isActive: true,
  });
  cleanup.users.push(adminUser._id.toString());

  const cats = await (await import("../src/services/categoryService.js")).listCategories(rid);
  if (cats.categories.length === 0) {
    const { createCategory } = await import("../src/services/categoryService.js");
    await createCategory(rid, { name: "Pricing Category", displayOrder: 1 });
  }
  const catList = await (await import("../src/services/categoryService.js")).listCategories(rid);
  categoryId = catList.categories[0]._id;

  item = await MenuItem.create({
    restaurantId: rid, categoryId,
    name: "Pricing Pizza",
    description: "test", price: 250, foodType: "VEG",
    isActive: true, isAvailable: true,
  });
  cleanup.menuItems.push(item._id.toString());

  const iid = item._id.toString();
  const sizeGroup = await createCustomizationGroup(rid, iid, {
    name: "Size", selectionType: "single", isRequired: true,
    minSelections: 1, maxSelections: 1,
    options: [
      { name: "Regular", additionalPrice: 0, isDefault: true },
      { name: "Large", additionalPrice: 50 },
    ],
  });
  const toppingsGroup = await createCustomizationGroup(rid, iid, {
    name: "Toppings", selectionType: "multiple", isRequired: false,
    minSelections: 0, maxSelections: 2,
    options: [
      { name: "Cheese Burst", additionalPrice: 30 },
      { name: "Olives", additionalPrice: 20, isAvailable: false },
    ],
  });
  const inactiveGroup = await createCustomizationGroup(rid, iid, {
    name: "Inactive Group", selectionType: "single", isRequired: false,
    minSelections: 0, maxSelections: 1, isActive: false,
    options: [{ name: "Inactive Opt", additionalPrice: 10 }],
  });

  sizeGroupId = sizeGroup._id.toString();
  toppingsGroupId = toppingsGroup._id.toString();
  largeOptionId = sizeGroup.options.find((o) => o.name === "Large")._id.toString();
  regularOptionId = sizeGroup.options.find((o) => o.name === "Regular")._id.toString();
  cheeseBurstId = toppingsGroup.options.find((o) => o.name === "Cheese Burst")._id.toString();
  olivesId = toppingsGroup.options.find((o) => o.name === "Olives")._id.toString();
  inactiveGroupId = inactiveGroup._id.toString();
}

async function main() {
  await seed();
  const rid = restaurant._id.toString();
  const iid = item._id.toString();
  const uid = adminUser._id.toString();

  // ===== P1: Base price rupees -> paise conversion (single item, no customization) =====
  {
    const order = await createOrder(rid, uid, {
      orderType: ORDER_TYPES.DINE_IN,
      items: [{ menuItemId: iid, quantity: 1, selectedCustomizations: [{ groupId: sizeGroupId, optionIds: [regularOptionId] }] }],
    });
    cleanup.orders.push(order._id.toString());
    const it = order.orderItems[0];
    check("P1 basePrice 250₹ = 25000 paise", it.basePrice === 25000, `got ${it.basePrice}`);
    check("P1 unitPrice 25000", it.unitPrice === 25000);
    check("P1 itemTotal 25000", it.itemTotal === 25000);
    check("P1 subtotal 25000", order.subtotal === 25000);
    check("P1 total 27500 (25000 + 2500 tax at 10%)", order.totalAmount === 27500, `got ${order.totalAmount}`);
    check("P1 menuItemId is raw id (snapshot only)", typeof it.menuItemId === "string" || !it.menuItemId.populated);
  }

  // ===== P2: Unit price = base + customization (paise) =====
  {
    const order = await createOrder(rid, uid, {
      orderType: ORDER_TYPES.DINE_IN,
      items: [{ menuItemId: iid, quantity: 1, selectedCustomizations: [
        { groupId: sizeGroupId, optionIds: [largeOptionId] },
        { groupId: toppingsGroupId, optionIds: [cheeseBurstId] },
      ] }],
    });
    cleanup.orders.push(order._id.toString());
    const it = order.orderItems[0];
    check("P2 basePrice 25000", it.basePrice === 25000);
    check("P2 customizationPrice 8000 (5000+3000)", it.customizationPrice === 8000, `got ${it.customizationPrice}`);
    check("P2 unitPrice 33000", it.unitPrice === 33000, `got ${it.unitPrice}`);
    check("P2 itemTotal 33000", it.itemTotal === 33000);
    check("P2 snapshot group names", it.selectedCustomizations.some((c) => c.groupName === "Size")
      && it.selectedCustomizations.some((c) => c.groupName === "Toppings"));
    check("P2 additionalPrice stored in paise", it.selectedCustomizations.find((c) => c.optionName === "Large").additionalPrice === 5000);
  }

  // ===== P3: Item total = unitPrice × quantity =====
  {
    const order = await createOrder(rid, uid, {
      orderType: ORDER_TYPES.TAKEAWAY,
      items: [{ menuItemId: iid, quantity: 3, selectedCustomizations: [{ groupId: sizeGroupId, optionIds: [largeOptionId] }] }],
    });
    cleanup.orders.push(order._id.toString());
    const it = order.orderItems[0];
    check("P3 unitPrice 30000 (25000+5000)", it.unitPrice === 30000);
    check("P3 itemTotal 90000 (30000×3)", it.itemTotal === 90000, `got ${it.itemTotal}`);
    check("P3 quantity 3", it.quantity === 3);
    check("P3 subtotal 90000", order.subtotal === 90000);
  }

  // ===== P4: Subtotal = sum of item totals (multi-item) =====
  {
    const order = await createOrder(rid, uid, {
      orderType: ORDER_TYPES.DINE_IN,
      items: [
        { menuItemId: iid, quantity: 2, selectedCustomizations: [{ groupId: sizeGroupId, optionIds: [regularOptionId] }] }, // 50000
        { menuItemId: iid, quantity: 1, selectedCustomizations: [{ groupId: sizeGroupId, optionIds: [largeOptionId] }] },   // 30000
      ],
    });
    cleanup.orders.push(order._id.toString());
    check("P4 item totals 50000 and 30000", order.orderItems[0].itemTotal === 50000 && order.orderItems[1].itemTotal === 30000);
    check("P4 subtotal 80000", order.subtotal === 80000, `got ${order.subtotal}`);
  }

  // ===== P5: Tax = round(subtotal × taxRate / 100), integer math =====
  {
    const order = await createOrder(rid, uid, {
      orderType: ORDER_TYPES.TAKEAWAY,
      items: [{ menuItemId: iid, quantity: 1, selectedCustomizations: [{ groupId: sizeGroupId, optionIds: [regularOptionId] }] }],
    }); // subtotal 25000, taxRate 10 -> 2500
    cleanup.orders.push(order._id.toString());
    check("P5 taxRate 10 stored", order.taxRate === 10, `got ${order.taxRate}`);
    check("P5 taxAmount 2500", order.taxAmount === 2500, `got ${order.taxAmount}`);
    check("P5 total 27500", order.totalAmount === 27500, `got ${order.totalAmount}`);
  }

  // ===== P6: Grand total = subtotal - discount + tax + delivery =====
  {
    const order = await createOrder(rid, uid, {
      orderType: ORDER_TYPES.DELIVERY,
      customer: { name: "P", phone: "9000000001" },
      deliveryAddress: "1 Test St, City 110001",
      items: [{ menuItemId: iid, quantity: 1, selectedCustomizations: [{ groupId: sizeGroupId, optionIds: [regularOptionId] }] }],
      discountAmount: 3000,
      deliveryCharge: 5000,
    }); // 25000 - 3000 + 2500 + 5000 = 29500
    cleanup.orders.push(order._id.toString());
    check("P6 discount 3000 stored", order.discountAmount === 3000);
    check("P6 delivery 5000 stored", order.deliveryCharge === 5000);
    check("P6 tax 2500 stored", order.taxAmount === 2500);
    check("P6 grand total 29500", order.totalAmount === 29500, `got ${order.totalAmount}`);
  }

  // ===== P7: Client-supplied prices ignored, server recomputed =====
  {
    const order = await createOrder(rid, uid, {
      orderType: ORDER_TYPES.DINE_IN,
      items: [{ menuItemId: iid, quantity: 1, selectedCustomizations: [{ groupId: sizeGroupId, optionIds: [regularOptionId] }], basePrice: 1, unitPrice: 1, itemTotal: 1, customizationPrice: 1 }],
    });
    cleanup.orders.push(order._id.toString());
    const it = order.orderItems[0];
    check("P7 basePrice recomputed 25000", it.basePrice === 25000, `got ${it.basePrice}`);
    check("P7 itemTotal recomputed 25000", it.itemTotal === 25000);
    check("P7 customizationPrice recomputed 0", it.customizationPrice === 0);
    check("P7 subtotal recomputed 25000", order.subtotal === 25000);
  }

  // ===== P8: Duplicate optionIds within a group rejected =====
  {
    try {
      await createOrder(rid, uid, {
        orderType: ORDER_TYPES.DINE_IN,
        items: [{ menuItemId: iid, quantity: 1, selectedCustomizations: [{ groupId: sizeGroupId, optionIds: [regularOptionId, regularOptionId] }] }],
      });
      check("P8 duplicate optionIds rejected", false);
    } catch (e) {
      check("P8 duplicate optionIds rejected", e.statusCode === 400, `got ${e.statusCode}: ${e.message}`);
    }
  }

  // ===== P9: Inactive option rejected =====
  {
    try {
      await createOrder(rid, uid, {
        orderType: ORDER_TYPES.DINE_IN,
        items: [{ menuItemId: iid, quantity: 1, selectedCustomizations: [{ groupId: toppingsGroupId, optionIds: [olivesId] }] }],
      });
      check("P9 inactive option rejected", false);
    } catch (e) {
      check("P9 inactive option rejected", e.statusCode === 400, `got ${e.statusCode}: ${e.message}`);
    }
  }

  // ===== P10: Inactive group rejected =====
  {
    try {
      await createOrder(rid, uid, {
        orderType: ORDER_TYPES.DINE_IN,
        items: [{ menuItemId: iid, quantity: 1, selectedCustomizations: [{ groupId: inactiveGroupId, optionIds: [] }] }],
      });
      check("P10 inactive group rejected", false);
    } catch (e) {
      check("P10 inactive group rejected", e.statusCode === 400, `got ${e.statusCode}: ${e.message}`);
    }
  }

  // ===== P11: Required group missing rejected =====
  {
    try {
      await createOrder(rid, uid, {
        orderType: ORDER_TYPES.DINE_IN,
        items: [{ menuItemId: iid, quantity: 1, selectedCustomizations: [{ groupId: toppingsGroupId, optionIds: [cheeseBurstId] }] }],
      });
      check("P11 required group missing rejected", false);
    } catch (e) {
      check("P11 required group missing rejected", e.statusCode === 400, `got ${e.statusCode}: ${e.message}`);
    }
  }

  // ===== P12: Duplicate optionIds rejected (price inflation via repeat selection prevented) =====
  {
    try {
      await createOrder(rid, uid, {
        orderType: ORDER_TYPES.DINE_IN,
        items: [{ menuItemId: iid, quantity: 1, selectedCustomizations: [{ groupId: toppingsGroupId, optionIds: [cheeseBurstId, cheeseBurstId] }] }],
      });
      check("P12 duplicate optionIds rejected (price inflation prevented)", false);
    } catch (e) {
      check("P12 duplicate optionIds rejected (price inflation prevented)", e.statusCode === 400, `got ${e.statusCode}: ${e.message}`);
    }
  }

  // ===== P13: Cross-restaurant item rejected =====
  {
    const other = await Restaurant.create({
      name: "Other Pricing Restaurant", slug: `other-pricing-${Date.now()}`,
      phone: "9000000002", address: { street: "x", city: "y", state: "z", postalCode: "110002", country: "India" },
      isActive: true,
    });
    cleanup.restaurants.push(other._id.toString());
    const otherCat = await (await mongoose.model("MenuCategory")).create({
      restaurantId: other._id, name: "Other Cat", displayOrder: 1,
    });
    const otherItem = await MenuItem.create({
      restaurantId: other._id, categoryId: otherCat._id, name: "Other Item",
      price: 100, foodType: "VEG", isActive: true, isAvailable: true,
    });
    cleanup.menuItems.push(otherItem._id.toString());
    try {
      await createOrder(rid, uid, {
        orderType: ORDER_TYPES.DINE_IN,
        items: [{ menuItemId: otherItem._id.toString(), quantity: 1 }],
      });
      check("P13 cross-restaurant item rejected", false);
    } catch (e) {
      check("P13 cross-restaurant item rejected", e.statusCode === 404, `got ${e.statusCode}: ${e.message}`);
    }
  }

  // ===== P14: Snapshot immutability after menu price update =====
  {
    const order = await createOrder(rid, uid, {
      orderType: ORDER_TYPES.DINE_IN,
      items: [{ menuItemId: iid, quantity: 2, selectedCustomizations: [{ groupId: sizeGroupId, optionIds: [largeOptionId] }] }],
    });
    cleanup.orders.push(order._id.toString());
    const before = { base: order.orderItems[0].basePrice, itemTotal: order.orderItems[0].itemTotal, subtotal: order.subtotal };
    await MenuItem.findByIdAndUpdate(iid, { price: 999 });
    const fetched = await Order.findById(order._id).lean();
    check("P14 snapshot basePrice unchanged", fetched.orderItems[0].basePrice === before.base, `was ${before.base} now ${fetched.orderItems[0].basePrice}`);
    check("P14 snapshot itemTotal unchanged", fetched.orderItems[0].itemTotal === before.itemTotal);
    check("P14 snapshot subtotal unchanged", fetched.subtotal === before.subtotal);
    await MenuItem.findByIdAndUpdate(iid, { price: 250 });
  }

  // ===== P15: taxRate snapshotted on order (historical) =====
  {
    const order = await createOrder(rid, uid, {
      orderType: ORDER_TYPES.DINE_IN,
      items: [{ menuItemId: iid, quantity: 1, selectedCustomizations: [{ groupId: sizeGroupId, optionIds: [regularOptionId] }] }],
    });
    cleanup.orders.push(order._id.toString());
    check("P15 taxRate field present = 10", order.taxRate === 10, `got ${order.taxRate}`);
    const fetched = await Order.findById(order._id).lean();
    check("P15 taxRate persisted = 10", fetched.taxRate === 10, `got ${fetched.taxRate}`);
    // Change restaurant tax rate; old order must keep 10.
    await Restaurant.findByIdAndUpdate(rid, { "settings.taxRate": 20 });
    const fetched2 = await Order.findById(order._id).lean();
    check("P15 taxRate immutable after restaurant tax change", fetched2.taxRate === 10, `got ${fetched2.taxRate}`);
    await Restaurant.findByIdAndUpdate(rid, { "settings.taxRate": 10 });
  }

  // ===== P16: taxAmount 0 when taxRate 0 =====
  {
    await Restaurant.findByIdAndUpdate(rid, { "settings.taxRate": 0 });
    const order = await createOrder(rid, uid, {
      orderType: ORDER_TYPES.TAKEAWAY,
      items: [{ menuItemId: iid, quantity: 1, selectedCustomizations: [{ groupId: sizeGroupId, optionIds: [regularOptionId] }] }],
    });
    cleanup.orders.push(order._id.toString());
    check("P16 taxRate 0 stored", order.taxRate === 0);
    check("P16 taxAmount 0", order.taxAmount === 0);
    check("P16 total == subtotal", order.totalAmount === order.subtotal);
    await Restaurant.findByIdAndUpdate(rid, { "settings.taxRate": 10 });
  }

  // ===== P17: Fractional tax rate rounding (integer paise, no float stored) =====
  {
    await Restaurant.findByIdAndUpdate(rid, { "settings.taxRate": 12.5 });
    const order = await createOrder(rid, uid, {
      orderType: ORDER_TYPES.DINE_IN,
      items: [{ menuItemId: iid, quantity: 1, selectedCustomizations: [{ groupId: sizeGroupId, optionIds: [regularOptionId] }] }],
    }); // subtotal 25000, tax = round(25000*12.5/100) = round(3125) = 3125
    cleanup.orders.push(order._id.toString());
    check("P17 taxRate 12.5 stored", order.taxRate === 12.5, `got ${order.taxRate}`);
    check("P17 taxAmount 3125 (integer paise)", order.taxAmount === 3125, `got ${order.taxAmount}`);
    check("P17 total 28125", order.totalAmount === 28125, `got ${order.totalAmount}`);
    check("P17 taxAmount is integer", Number.isInteger(order.taxAmount));
    await Restaurant.findByIdAndUpdate(rid, { "settings.taxRate": 10 });
  }

  // ===== P18: Delivery charge only for DELIVERY type =====
  {
    const order = await createOrder(rid, uid, {
      orderType: ORDER_TYPES.DINE_IN,
      items: [{ menuItemId: iid, quantity: 1, selectedCustomizations: [{ groupId: sizeGroupId, optionIds: [regularOptionId] }] }],
      deliveryCharge: 5000,
    });
    cleanup.orders.push(order._id.toString());
    check("P18 deliveryCharge 0 for DINE_IN", order.deliveryCharge === 0, `got ${order.deliveryCharge}`);
    check("P18 total excludes delivery", order.totalAmount === 27500, `got ${order.totalAmount}`);
  }

  // ===== P19: Discount cannot exceed subtotal =====
  {
    try {
      await createOrder(rid, uid, {
        orderType: ORDER_TYPES.DINE_IN,
        items: [{ menuItemId: iid, quantity: 1, selectedCustomizations: [{ groupId: sizeGroupId, optionIds: [regularOptionId] }] }],
        discountAmount: 999999,
      });
      check("P19 discount exceeds subtotal rejected", false);
    } catch (e) {
      check("P19 discount exceeds subtotal rejected", e.statusCode === 400, `got ${e.statusCode}: ${e.message}`);
    }
  }

  // ===== P20: GET order by id returns snapshot only, no live menuItem population =====
  {
    const order = await createOrder(rid, uid, {
      orderType: ORDER_TYPES.DINE_IN,
      items: [{ menuItemId: iid, quantity: 1, selectedCustomizations: [{ groupId: sizeGroupId, optionIds: [regularOptionId] }] }],
    });
    cleanup.orders.push(order._id.toString());
    const fetched = await Order.findById(order._id).lean();
    check("P20 stored taxRate present", fetched.taxRate === 10);
    check("P20 menuItemId is a raw id (not a populated live object)", typeof fetched.orderItems[0].menuItemId === "string" || fetched.orderItems[0].menuItemId instanceof mongoose.Types.ObjectId);
    check("P20 itemName snapshot stored", fetched.orderItems[0].itemName === "Pricing Pizza");
    check("P20 unitPrice snapshot stored", fetched.orderItems[0].unitPrice === 25000);
    // Change live price, re-fetch via service getter equivalent (direct find) - snapshot unchanged.
    await MenuItem.findByIdAndUpdate(iid, { price: 500 });
    const after = await Order.findById(order._id).lean();
    check("P20 snapshot basePrice unchanged after live price change", after.orderItems[0].basePrice === 25000);
    await MenuItem.findByIdAndUpdate(iid, { price: 250 });
  }

  // Cleanup
  await Order.deleteMany({ _id: { $in: cleanup.orders.filter(Boolean) } });
  await MenuItem.deleteMany({ _id: { $in: cleanup.menuItems.filter(Boolean) } });
  await Restaurant.deleteMany({ _id: { $in: cleanup.restaurants.filter(Boolean) } });
  await User.deleteMany({ _id: { $in: cleanup.users.filter(Boolean) } });

  console.log(`\nResults: ${passed} passed, ${failed} failed.`);
  await mongoose.disconnect();
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((e) => { console.error("TEST ERROR:", e.message); process.exit(1); });
