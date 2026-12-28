import mongoose from "mongoose";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";

dotenv.config();

const API = "http://localhost:5000/api";

const toHeaders = (arg) => {
  if (!arg) return undefined;
  if (typeof arg === "string") return auth(arg);
  if (arg.headers) return arg.headers;
  return arg;
};

const api = {
  async req(method, path, { body, headers } = {}) {
    const res = await fetch(`${API}${path}`, {
      method,
      headers: { "Content-Type": "application/json", ...(headers || {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    return { status: res.status, data };
  },
  post(path, body, arg) { return this.req("POST", path, { body, headers: toHeaders(arg) }); },
  patch(path, body, arg) { return this.req("PATCH", path, { body, headers: toHeaders(arg) }); },
  get(path, arg) { return this.req("GET", path, { headers: toHeaders(arg) }); },
};

let passed = 0;
let failed = 0;
const check = (name, cond, detail = "") => {
  if (cond) { passed++; console.log(`PASS: ${name} ${detail}`); }
  else { failed++; console.log(`FAIL: ${name} ${detail}`); }
};

const auth = (t) => ({ Authorization: `Bearer ${t}` });

const login = async (slug, email, password) => {
  const r = await api.post("/auth/login", { restaurantSlug: slug, email, password });
  if (r.status !== 200 || !r.data.accessToken) throw new Error(`login failed ${email}: ${r.status} ${JSON.stringify(r.data)}`);
  return r.data.accessToken;
};

const last = (order) => order.statusHistory[order.statusHistory.length - 1];
const countTransition = (order, from, to) =>
  order.statusHistory.filter((e) => e.fromStatus === from && e.toStatus === to).length;

const cleanupIds = { orders: [], menuItem: null, cashier: null, kitchen: null, otherUser: null, otherRestaurant: null, otherOrder: null };

async function main() {
  await mongoose.connect(process.env.MONGO_URI);
  const { Restaurant, User, MenuItem, Order, Sequence } = await import("../src/models/index.js");
  const { ROLES } = await import("../src/constants/roles.js");

  const mainRest = await Restaurant.findOne();
  if (!mainRest) { console.error("No main restaurant"); process.exit(1); }
  const mainId = mainRest._id;

  // Idempotent pre-clean of test artifacts (ZZ / zz prefixes only).
  await Order.deleteMany({ customerName: /^ZZ / });
  await MenuItem.deleteMany({ name: "ZZ Status Pizza" });
  await User.deleteMany({ email: /^zz-(cashier|kitchen|other)[^@]*@test\.local$/ });
  await Restaurant.deleteMany({ slug: /^zz-other-status/ });

  // --- Auth: admin (all), cashier (order update), kitchen (no order update) ---
  const adminToken = await login(mainRest.slug, "admin@pizzaos.com", "1234567890123");
  const adminDoc = await User.findOne({ email: "admin@pizzaos.com", restaurantId: mainId });

  const pw = "Password12345";
  const hash = await bcrypt.hash(pw, 10);
  const cashier = await User.create({ name: "ZZ Cashier", email: "zz-cashier@test.local", password: hash, role: ROLES.CASHIER, restaurantId: mainId, isActive: true });
  const kitchen = await User.create({ name: "ZZ Kitchen", email: "zz-kitchen@test.local", password: hash, role: ROLES.KITCHEN, restaurantId: mainId, isActive: true });
  const cashierToken = await login(mainRest.slug, "zz-cashier@test.local", pw);
  const kitchenToken = await login(mainRest.slug, "zz-kitchen@test.local", pw);
  cleanupIds.cashier = cashier._id.toString();
  cleanupIds.kitchen = kitchen._id.toString();

  // --- Second restaurant + user + order (cross-restaurant isolation) ---
  const otherRes = await Restaurant.create({ name: "ZZ Other Status Restaurant", slug: `zz-other-status-${Date.now()}`, phone: "0000000000", address: { street: "x", city: "y", state: "z", postalCode: "12345" }, isActive: true });
  const otherUser = await User.create({ name: "ZZ Other User", email: "zz-other@test.local", password: hash, role: ROLES.ADMIN, restaurantId: otherRes._id, isActive: true });
  const otherToken = await login(otherRes.slug, "zz-other@test.local", pw);
  const otherSeq = await Sequence.findOneAndUpdate({ _id: otherRes._id }, { $inc: { orderCounter: 1 } }, { upsert: true, returnDocument: "after" });
  const otherOrder = await Order.create({
    restaurantId: otherRes._id,
    orderNumber: `ORD-${String(otherSeq.orderCounter).padStart(6, "0")}`,
    orderType: "DINE_IN", orderStatus: "PENDING", createdBy: otherUser._id,
    customerName: "ZZ Other Customer", customerPhone: "0000000000",
    orderItems: [{ menuItemId: new mongoose.Types.ObjectId(), itemName: "ZZ Other Item", quantity: 1, basePrice: 10000, unitPrice: 10000, customizationPrice: 0, itemTotal: 10000, selectedCustomizations: [] }],
    subtotal: 10000, totalAmount: 10000, currency: "INR",
    statusHistory: [{ fromStatus: null, toStatus: "PENDING", changedBy: otherUser._id, timestamp: new Date(), note: "Order created" }],
  });
  cleanupIds.otherRestaurant = otherRes._id.toString();
  cleanupIds.otherUser = otherUser._id.toString();
  cleanupIds.otherOrder = otherOrder._id.toString();

  // --- Test menu item with a required single-select "Size" group ---
  const categories = await (await import("../src/services/categoryService.js")).listCategories(mainId.toString());
  const categoryId = categories.categories[0]._id;
  const item = await MenuItem.create({ restaurantId: mainId, categoryId, name: "ZZ Status Pizza", description: "test", price: 200, foodType: "VEG", isActive: true, isAvailable: true });
  cleanupIds.menuItem = item._id.toString();
  const { createCustomizationGroup } = await import("../src/services/customizationService.js");
  const sizeGroup = await createCustomizationGroup(mainId.toString(), item._id.toString(), {
    name: "Size", selectionType: "single", isRequired: true, minSelections: 1, maxSelections: 1,
    options: [ { name: "Regular", additionalPrice: 0, isDefault: true }, { name: "Large", additionalPrice: 50 } ],
  });
  const sizeGroupId = sizeGroup._id.toString();
  const regularOptionId = sizeGroup.options.find((o) => o.name === "Regular")._id.toString();
  const largeOptionId = sizeGroup.options.find((o) => o.name === "Large")._id.toString();

  const makeOrder = async (token, { name, phone = "9000000000", option = regularOptionId, orderType = "DINE_IN", deliveryAddress = null, quantity = 1 } = {}) => {
    const payload = {
      orderType,
      customer: { name, phone },
      items: [{ menuItemId: item._id.toString(), quantity, selectedCustomizations: [{ groupId: sizeGroupId, optionIds: [option] }] }],
      discountAmount: 0,
    };
    if (orderType === "DELIVERY") payload.deliveryAddress = deliveryAddress || "1 Test Road";
    const r = await api.post("/orders", payload, { headers: auth(token) });
    if (r.status !== 201) throw new Error(`order create failed: ${r.status} ${JSON.stringify(r.data)}`);
    cleanupIds.orders.push(r.data.order._id);
    return r.data.order;
  };

  const patch = (orderId, body, token) => api.patch(`/orders/${orderId}/status`, body, { headers: auth(token) });

  // ===== 1. Initial history on creation =====
  const orderFull = await makeOrder(adminToken, { name: "ZZ Full Lifecycle Customer" });
  check("C1 created order is PENDING", orderFull.orderStatus === "PENDING");
  check("C1 initial history length = 1", orderFull.statusHistory.length === 1, `got ${orderFull.statusHistory.length}`);
  check("C1 initial entry toStatus PENDING, fromStatus null", last(orderFull).toStatus === "PENDING" && last(orderFull).fromStatus === null);
  check("C1 initial entry note 'Order created'", last(orderFull).note === "Order created");
  check("C1 initial entry changedBy = creator (admin)", String(last(orderFull).changedBy) === adminDoc._id.toString());
  check("C1 lifecycle timestamps null on create", orderFull.confirmedAt == null && orderFull.preparingAt == null && orderFull.readyAt == null && orderFull.completedAt == null && orderFull.cancelledAt == null);

  // ===== 2. Happy path full lifecycle =====
  let r = await patch(orderFull._id, { status: "CONFIRMED", note: "Order accepted" }, adminToken);
  check("C2 PENDING->CONFIRMED 200", r.status === 200, `got ${r.status}: ${r.data?.message}`);
  check("C2b status CONFIRMED", r.data.order.orderStatus === "CONFIRMED");
  check("C2c confirmedAt set", r.data.order.confirmedAt != null);
  check("C2d preparingAt/readyAt/completedAt/cancelledAt null", r.data.order.preparingAt == null && r.data.order.readyAt == null && r.data.order.completedAt == null && r.data.order.cancelledAt == null);
  check("C2e history length 2 (initial + confirm)", r.data.order.statusHistory.length === 2);
  check("C2f confirm entry from PENDING to CONFIRMED, note recorded", last(r.data.order).fromStatus === "PENDING" && last(r.data.order).toStatus === "CONFIRMED" && last(r.data.order).note === "Order accepted");
  check("C2g confirm entry changedBy = admin", String(last(r.data.order).changedBy) === adminDoc._id.toString());
  const confirmedAt = r.data.order.confirmedAt;

  r = await patch(orderFull._id, { status: "PREPARING" }, adminToken);
  check("C3 CONFIRMED->PREPARING 200", r.status === 200, `got ${r.status}: ${r.data?.message}`);
  check("C3b preparingAt set", r.data.order.preparingAt != null);
  check("C3c confirmedAt not overwritten", r.data.order.confirmedAt === confirmedAt);
  check("C3d readyAt/completedAt/cancelledAt still null", r.data.order.readyAt == null && r.data.order.completedAt == null && r.data.order.cancelledAt == null);
  check("C3e history length 3", r.data.order.statusHistory.length === 3);
  check("C3f prepare entry from CONFIRMED to PREPARING", last(r.data.order).fromStatus === "CONFIRMED" && last(r.data.order).toStatus === "PREPARING");
  const preparingAt = r.data.order.preparingAt;

  r = await patch(orderFull._id, { status: "READY" }, adminToken);
  check("C4 PREPARING->READY 200", r.status === 200, `got ${r.status}: ${r.data?.message}`);
  check("C4b readyAt set", r.data.order.readyAt != null);
  check("C4c confirmedAt/preparingAt preserved", r.data.order.confirmedAt === confirmedAt && r.data.order.preparingAt === preparingAt);
  check("C4d completedAt/cancelledAt null", r.data.order.completedAt == null && r.data.order.cancelledAt == null);
  check("C4e history length 4", r.data.order.statusHistory.length === 4);
  const readyAt = r.data.order.readyAt;

  r = await patch(orderFull._id, { status: "COMPLETED" }, adminToken);
  check("C5 READY->COMPLETED 200", r.status === 200, `got ${r.status}: ${r.data?.message}`);
  check("C5b completedAt set", r.data.order.completedAt != null);
  check("C5c confirmedAt/preparingAt/readyAt preserved", r.data.order.confirmedAt === confirmedAt && r.data.order.preparingAt === preparingAt && r.data.order.readyAt === readyAt);
  check("C5d cancelledAt null on completed", r.data.order.cancelledAt == null);
  check("C5e history length 5 (initial + 4 transitions)", r.data.order.statusHistory.length === 5);
  check("C5f history chain intact (each fromStatus = prev toStatus)", (() => { const h = r.data.order.statusHistory; for (let i = 1; i < h.length; i++) if (h[i].fromStatus !== h[i - 1].toStatus) return false; return true; })());

  // ===== 3. Cancellation from PENDING (with reason) =====
  const orderCancelPending = await makeOrder(adminToken, { name: "ZZ Cancel Pending Customer" });
  r = await patch(orderCancelPending._id, { status: "CANCELLED", cancellationReason: "Customer cancelled" }, adminToken);
  check("C6 PENDING->CANCELLED 200", r.status === 200, `got ${r.status}: ${r.data?.message}`);
  check("C6b cancelledAt set", r.data.order.cancelledAt != null);
  check("C6c history length 2", r.data.order.statusHistory.length === 2);
  check("C6d cancel entry has cancellationReason", last(r.data.order).cancellationReason === "Customer cancelled");
  check("C6e cancel entry from PENDING to CANCELLED", last(r.data.order).fromStatus === "PENDING" && last(r.data.order).toStatus === "CANCELLED");

  // ===== 4. Cancellation from CONFIRMED (with reason) =====
  const orderCancelConfirmed = await makeOrder(adminToken, { name: "ZZ Cancel Confirmed Customer" });
  await patch(orderCancelConfirmed._id, { status: "CONFIRMED" }, adminToken);
  r = await patch(orderCancelConfirmed._id, { status: "CANCELLED", cancellationReason: "Out of stock" }, adminToken);
  check("C7 CONFIRMED->CANCELLED 200", r.status === 200, `got ${r.status}: ${r.data?.message}`);
  check("C7b cancelledAt set", r.data.order.cancelledAt != null);
  check("C7c history length 3 (initial + confirm + cancel)", r.data.order.statusHistory.length === 3);
  check("C7d cancel entry reason 'Out of stock'", last(r.data.order).cancellationReason === "Out of stock");
  check("C7e cancel entry from CONFIRMED to CANCELLED", last(r.data.order).fromStatus === "CONFIRMED" && last(r.data.order).toStatus === "CANCELLED");

  // ===== 5. Missing cancellation reason -> 400, unchanged =====
  const orderMissingReason = await makeOrder(adminToken, { name: "ZZ Missing Reason Customer" });
  r = await patch(orderMissingReason._id, { status: "CANCELLED" }, adminToken);
  check("C8 CANCELLED without reason -> 400", r.status === 400, `got ${r.status}: ${r.data?.message}`);
  check("C8b order still PENDING (no change)", r.status === 400 && (await api.get(`/orders/${orderMissingReason._id}`, { headers: auth(adminToken) })).data.order.orderStatus === "PENDING");
  check("C8c history still length 1", (await api.get(`/orders/${orderMissingReason._id}`, { headers: auth(adminToken) })).data.order.statusHistory.length === 1);

  // ===== 6. Invalid skipped transitions -> 400 =====
  const orderSkipped = await makeOrder(adminToken, { name: "ZZ Skipped Customer" });
  r = await patch(orderSkipped._id, { status: "READY" }, adminToken); // skips CONFIRMED/PREPARING
  check("C9 PENDING->READY (skipped) -> 400", r.status === 400, `got ${r.status}: ${r.data?.message}`);
  check("C9b order still PENDING", (await api.get(`/orders/${orderSkipped._id}`, { headers: auth(adminToken) })).data.order.orderStatus === "PENDING");

  const orderSkip2 = await makeOrder(adminToken, { name: "ZZ Skip2 Customer" });
  r = await patch(orderSkip2._id, { status: "COMPLETED" }, adminToken); // skips many
  check("C10 PENDING->COMPLETED (skipped) -> 400", r.status === 400, `got ${r.status}: ${r.data?.message}`);

  // ===== 7. Terminal states =====
  const orderTerminal = await makeOrder(adminToken, { name: "ZZ Terminal Customer" });
  for (const s of ["CONFIRMED", "PREPARING", "READY", "COMPLETED"]) {
    r = await patch(orderTerminal._id, { status: s }, adminToken);
    check(`C11 terminal path ->${s} 200`, r.status === 200, `got ${r.status}: ${r.data?.message}`);
  }
  check("C11b terminal order COMPLETED", r.data.order.orderStatus === "COMPLETED");
  r = await patch(orderTerminal._id, { status: "CONFIRMED" }, adminToken); // out of terminal
  check("C12 COMPLETED->CONFIRMED (closed) -> 400", r.status === 400, `got ${r.status}: ${r.data?.message}`);
  r = await patch(orderTerminal._id, { status: "COMPLETED" }, adminToken); // same terminal
  check("C13 COMPLETED->COMPLETED (already) -> 409", r.status === 409, `got ${r.status}: ${r.data?.message}`);
  check("C13b history still length 5 (no extra entries)", r.status === 409 && (await api.get(`/orders/${orderTerminal._id}`, { headers: auth(adminToken) })).data.order.statusHistory.length === 5);

  // ===== 8. Already cancelled cannot reactivate =====
  const orderAlreadyCancelled = await makeOrder(adminToken, { name: "ZZ Already Cancelled Customer" });
  await patch(orderAlreadyCancelled._id, { status: "CANCELLED", cancellationReason: "Test cancel" }, adminToken);
  r = await patch(orderAlreadyCancelled._id, { status: "CONFIRMED" }, adminToken);
  check("C14 CANCELLED->CONFIRMED (reactivate) -> 400", r.status === 400, `got ${r.status}: ${r.data?.message}`);
  r = await patch(orderAlreadyCancelled._id, { status: "CANCELLED" }, adminToken);
  check("C15 CANCELLED->CANCELLED -> 409", r.status === 409, `got ${r.status}: ${r.status}`);

  // ===== 9. Invalid / missing status value and body =====
  const orderBadStatus = await makeOrder(adminToken, { name: "ZZ Bad Status Customer" });
  r = await patch(orderBadStatus._id, { status: "BOGUS" }, adminToken);
  check("C16 invalid status value -> 400", r.status === 400, `got ${r.status}`);
  r = await patch(orderBadStatus._id, {}, adminToken);
  check("C17 missing status -> 400", r.status === 400, `got ${r.status}`);
  r = await patch(orderBadStatus._id, { status: "" }, adminToken);
  check("C18 empty status -> 400", r.status === 400, `got ${r.status}`);

  // ===== 10. Invalid / nonexistent order id =====
  r = await patch("badid", { status: "CONFIRMED" }, adminToken);
  check("C19 malformed order id -> 400", r.status === 400, `got ${r.status}`);
  r = await patch(new mongoose.Types.ObjectId(), { status: "CONFIRMED" }, adminToken);
  check("C20 nonexistent order -> 404", r.status === 404, `got ${r.status}`);

  // ===== 11. Unauthorized / forbidden =====
  r = await patch(orderFull._id, { status: "CONFIRMED" });
  check("C21 no token -> 401", r.status === 401, `got ${r.status}`);
  // orderFull is COMPLETED now; use a fresh order for the kitchen forbidden test
  const orderKitchen = await makeOrder(adminToken, { name: "ZZ Kitchen Forbidden Customer" });
  r = await patch(orderKitchen._id, { status: "CONFIRMED" }, kitchenToken);
  check("C22 kitchen (no order update perm) -> 403", r.status === 403, `got ${r.status}: ${r.data?.message}`);
  check("C22b kitchen cannot change status (still PENDING)", (await api.get(`/orders/${orderKitchen._id}`, { headers: auth(adminToken) })).data.order.orderStatus === "PENDING");

  // cashier (has ORDERS_UPDATE) can confirm
  const orderCashier = await makeOrder(adminToken, { name: "ZZ Cashier Allowed Customer" });
  r = await patch(orderCashier._id, { status: "CONFIRMED" }, cashierToken);
  check("C23 cashier (has ORDERS_UPDATE) -> 200", r.status === 200, `got ${r.status}`);

  // ===== 12. Cross-restaurant isolation =====
  r = await patch(cleanupIds.otherOrder, { status: "CONFIRMED" }, adminToken);
  check("C24 admin updates other-restaurant order -> 404", r.status === 404, `got ${r.status}`);
  r = await patch(orderFull._id, { status: "CONFIRMED" }, otherToken);
  check("C25 other-restaurant user updates main order -> 404", r.status === 404, `got ${r.status}`);

  // ===== 13. Client-supplied identity fields ignored =====
  const orderSpoof = await makeOrder(adminToken, { name: "ZZ Spoof Customer" });
  r = await patch(orderSpoof._id, { status: "CONFIRMED", restaurantId: cleanupIds.otherRestaurant, changedBy: cleanupIds.otherUser, note: "spoofed" }, adminToken);
  check("C26 spoofed restaurantId/changedBy ignored -> 200", r.status === 200, `got ${r.status}`);
  check("C26b order still belongs to main restaurant", r.data.order.restaurantId === mainId.toString());
  check("C26c history changedBy = admin (not spoofed)", String(last(r.data.order).changedBy) === adminDoc._id.toString());
  check("C26d note from body recorded", last(r.data.order).note === "spoofed");

  // ===== 14. Concurrent update conflict =====
  const orderConcurrent = await makeOrder(adminToken, { name: "ZZ Concurrent Customer" });
  const [c1, c2] = await Promise.all([
    patch(orderConcurrent._id, { status: "CONFIRMED" }, adminToken),
    patch(orderConcurrent._id, { status: "CONFIRMED" }, cashierToken),
  ]);
  const statuses = [c1.status, c2.status].sort();
  check("C27 concurrent: one 200 one 409", statuses[0] === 200 && statuses[1] === 409, `got [${c1.status}, ${c2.status}]`);
  const concurrentFinal = await api.get(`/orders/${orderConcurrent._id}`, { headers: auth(adminToken) });
  check("C27b concurrent final status CONFIRMED", concurrentFinal.data.order.orderStatus === "CONFIRMED");
  check("C27c only one PENDING->CONFIRMED history entry (no duplicate)", countTransition(concurrentFinal.data.order, "PENDING", "CONFIRMED") === 1);
  check("C27d history length 2 (no duplicate entry)", concurrentFinal.data.order.statusHistory.length === 2);

  // ===== 15. History preservation across many updates on one order =====
  const orderHistory = await makeOrder(adminToken, { name: "ZZ History Chain Customer" });
  const seq = ["CONFIRMED", "PREPARING", "READY", "COMPLETED"];
  let chainOk = true;
  let expectedLen = 1;
  for (const s of seq) {
    r = await patch(orderHistory._id, { status: s }, adminToken);
    if (r.status !== 200) chainOk = false;
    expectedLen++;
    if (r.status === 200 && r.data.order.statusHistory.length !== expectedLen) chainOk = false;
  }
  check("C28 history grows by exactly 1 per transition and chain intact", chainOk && r.data.order.statusHistory.length === 5);

  // ===== Cleanup (leave DB clean; pre-clean handles crashed runs) =====
  await Order.deleteMany({ _id: { $in: cleanupIds.orders.filter(Boolean) } });
  if (cleanupIds.otherOrder) await Order.deleteOne({ _id: cleanupIds.otherOrder });
  if (cleanupIds.menuItem) await MenuItem.deleteOne({ _id: cleanupIds.menuItem });
  if (cleanupIds.cashier) await User.deleteOne({ _id: cleanupIds.cashier });
  if (cleanupIds.kitchen) await User.deleteOne({ _id: cleanupIds.kitchen });
  if (cleanupIds.otherUser) await User.deleteOne({ _id: cleanupIds.otherUser });
  if (cleanupIds.otherRestaurant) {
    await Restaurant.deleteOne({ _id: cleanupIds.otherRestaurant });
    await Sequence.deleteOne({ _id: new mongoose.Types.ObjectId(cleanupIds.otherRestaurant) });
  }
  await Order.deleteMany({ customerName: /^ZZ / });

  console.log(`\nResults: ${passed} passed, ${failed} failed.`);
  await mongoose.disconnect();
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((e) => { console.error("TEST ERROR:", e.message); process.exit(1); });
