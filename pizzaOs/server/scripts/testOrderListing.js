import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

const API = "http://localhost:5000/api";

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
  get(path, headers) { return this.req("GET", path, { headers }); },
  post(path, body, headers) { return this.req("POST", path, { body, headers }); },
};

let passed = 0;
let failed = 0;
const check = (name, cond, detail = "") => {
  if (cond) { passed++; console.log(`PASS: ${name} ${detail}`); }
  else { failed++; console.log(`FAIL: ${name} ${detail}`); }
};

const login = async () => {
  const r = await api.post("/auth/login", {
    restaurantSlug: "pizzaos-varanasi",
    email: "admin@pizzaos.com",
    password: "1234567890123",
  });
  return r.data.accessToken;
};

const auth = (t) => ({ Authorization: `Bearer ${t}` });

const cleanupIds = { menuItem: null, orders: [], otherRestaurant: null };

async function main() {
  await mongoose.connect(process.env.MONGO_URI);
  const { Restaurant, User, MenuItem, Order, Sequence } = await import("../src/models/index.js");
  const restaurant = await Restaurant.findOne();
  const user = await User.findOne();
  if (!restaurant || !user) { console.error("No restaurant/user"); process.exit(1); }

  const token = await login();
  const h = auth(token);
  const rid = restaurant._id.toString();

  // --- Setup: a menu item with a required Size group and a Toppings group ---
  const categories = await (await import("../src/services/categoryService.js")).listCategories(rid);
  const categoryId = categories.categories[0]._id;

  const item = await MenuItem.create({
    restaurantId: restaurant._id, categoryId, name: "ZZ List Pizza",
    description: "test", price: 200, foodType: "VEG", isActive: true, isAvailable: true,
  });
  cleanupIds.menuItem = item._id.toString();

  const { createCustomizationGroup } = await import("../src/services/customizationService.js");
  const sizeGroup = await createCustomizationGroup(rid, item._id.toString(), {
    name: "Size", selectionType: "single", isRequired: true, minSelections: 1, maxSelections: 1,
    options: [
      { name: "Regular", additionalPrice: 0, isDefault: true },
      { name: "Large", additionalPrice: 50 },
    ],
  });
  const toppingsGroup = await createCustomizationGroup(rid, item._id.toString(), {
    name: "Toppings", selectionType: "multiple", isRequired: false, minSelections: 0, maxSelections: 2,
    options: [
      { name: "Cheese Burst", additionalPrice: 50 },
      { name: "Extra Cheese", additionalPrice: 30 },
    ],
  });
  const sizeGroupId = sizeGroup._id.toString();
  const toppingsGroupId = toppingsGroup._id.toString();
  const largeOptionId = sizeGroup.options.find(o => o.name === "Large")._id.toString();
  const regularOptionId = sizeGroup.options.find(o => o.name === "Regular")._id.toString();
  const cheeseBurstId = toppingsGroup.options.find(o => o.name === "Cheese Burst")._id.toString();
  const extraCheeseId = toppingsGroup.options.find(o => o.name === "Extra Cheese")._id.toString();

  // Helper to create an order via API with given customer/type/qty/customizations/discount.
  const makeOrder = async (payload) => {
    const r = await api.post("/orders", payload, h);
    if (r.status !== 201) throw new Error("order create failed: " + JSON.stringify(r.data));
    cleanupIds.orders.push(r.data.order._id.toString());
    return r.data.order;
  };

  // Order A: DINE_IN, customer "Rahul Sharma", phone 9876543210, qty 1 Large + Cheese Burst (no discount)
  // base 20000 + Large 5000 + Cheese 5000 = 30000
  const orderA = await makeOrder({
    orderType: "DINE_IN",
    customer: { name: "Rahul Sharma", phone: "9876543210" },
    items: [{ menuItemId: item._id.toString(), quantity: 1,
      selectedCustomizations: [{ groupId: sizeGroupId, optionIds: [largeOptionId] }, { groupId: toppingsGroupId, optionIds: [cheeseBurstId] }] }],
  });

  // Order B: TAKEAWAY, customer "Priya Patel", phone 9123456789, qty 2 Regular (no toppings)
  // base 20000, qty 2 = 40000
  const orderB = await makeOrder({
    orderType: "TAKEAWAY",
    customer: { name: "Priya Patel", phone: "9123456789" },
    items: [{ menuItemId: item._id.toString(), quantity: 2,
      selectedCustomizations: [{ groupId: sizeGroupId, optionIds: [regularOptionId] }] }],
  });

  // Order C: DELIVERY, customer "Sita Singh", phone 9999888877, qty 1 Regular, deliveryCharge 3000
  // base 20000 + 3000 = 23000
  const orderC = await makeOrder({
    orderType: "DELIVERY",
    customer: { name: "Sita Singh", phone: "9999888877" },
    deliveryAddress: "1 Test Road",
    items: [{ menuItemId: item._id.toString(), quantity: 1,
      selectedCustomizations: [{ groupId: sizeGroupId, optionIds: [regularOptionId] }] }],
    deliveryCharge: 3000,
  });

  // Order D: DINE_IN, customer "Rahul Sharma" (same name), qty 1 Regular, discount 5000 paise
  // base 20000 - 5000 = 15000
  const orderD = await makeOrder({
    orderType: "DINE_IN",
    customer: { name: "Rahul Sharma", phone: "9876543210" },
    items: [{ menuItemId: item._id.toString(), quantity: 1,
      selectedCustomizations: [{ groupId: sizeGroupId, optionIds: [regularOptionId] }] }],
    discountAmount: 5000,
  });

  // Backdate orderA's createdAt to 10 days ago for date-range testing (raw collection to bypass Mongoose timestamps).
  const tenDaysAgo = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000);
  await Order.collection.updateOne({ _id: new mongoose.Types.ObjectId(orderA._id) }, { $set: { createdAt: tenDaysAgo } });
  const orderACheck = await Order.findById(orderA._id).lean();
  check("T9-pre backdate orderA createdAt to 10 days ago", orderACheck.createdAt.getTime() === tenDaysAgo.getTime());

  // ===== Listing tests =====
  // 1. Retrieve all (should be 4 in restaurant A; plus we'll add a second restaurant order later)
  const listAll = await api.get("/orders?limit=100", h);
  check("T1 list all returns 200", listAll.status === 200);
  check("T1 list total = 4", listAll.data.pagination.total === 4, `got ${listAll.data.pagination.total}`);
  check("T1 list returns orders array", Array.isArray(listAll.data.orders));
  check("T1 pagination has page/limit/total/totalPages/hasNextPage/hasPrevPage",
    listAll.data.pagination && "page" in listAll.data.pagination && "total" in listAll.data.pagination && "totalPages" in listAll.data.pagination && "hasNextPage" in listAll.data.pagination && "hasPrevPage" in listAll.data.pagination);

  // 2. Pagination: limit=2 page=1
  const page1 = await api.get("/orders?page=1&limit=2", h);
  check("T2 pagination page1 total=4", page1.data.pagination.total === 4);
  check("T2 pagination page1 returns 2 orders", page1.data.orders.length === 2);
  check("T2 hasNextPage true", page1.data.pagination.hasNextPage === true);
  check("T2 hasPrevPage false", page1.data.pagination.hasPrevPage === false);
  const page2 = await api.get("/orders?page=2&limit=2", h);
  check("T2b page2 returns 2 orders", page2.data.orders.length === 2);
  check("T2b page2 hasPrevPage true", page2.data.pagination.hasPrevPage === true);

  // 3. Empty result: filter by a status that matches none... but all statuses are used. Use minTotal huge.
  const empty = await api.get("/orders?minTotal=999999999", h);
  check("T3 empty result handled", empty.status === 200 && empty.data.orders.length === 0 && empty.data.pagination.total === 0);

  // 4. Search by order number
  const searchNum = await api.get(`/orders?search=${orderA.orderNumber}`, h);
  check("T4 search by order number finds it", searchNum.data.pagination.total === 1 && searchNum.data.orders[0].orderNumber === orderA.orderNumber);

  // 5. Search by customer name (case-insensitive)
  const searchName = await api.get("/orders?search=rahul", h);
  check("T5 search customer name (case-insensitive) = 2", searchName.data.pagination.total === 2, `got ${searchName.data.pagination.total}`);

  // 6. Search by phone
  const searchPhone = await api.get("/orders?search=9876543210", h);
  check("T6 search by phone = 2", searchPhone.data.pagination.total === 2, `got ${searchPhone.data.pagination.total}`);

  // 7. Filter by status
  const pending = await api.get("/orders?status=PENDING", h);
  check("T7 filter status PENDING", pending.data.pagination.total === 4, `got ${pending.data.pagination.total}`); // all created PENDING
  const completed = await api.get("/orders?status=COMPLETED", h);
  check("T7b filter status COMPLETED = 0", completed.data.pagination.total === 0);

  // 8. Filter by order type
  const dine = await api.get("/orders?orderType=DINE_IN", h);
  check("T8 filter DINE_IN = 2", dine.data.pagination.total === 2, `got ${dine.data.pagination.total}`);
  const takeaway = await api.get("/orders?orderType=TAKEAWAY", h);
  check("T8b filter TAKEAWAY = 1", takeaway.data.pagination.total === 1);
  const delivery = await api.get("/orders?orderType=DELIVERY", h);
  check("T8c filter DELIVERY = 1", delivery.data.pagination.total === 1);

  // 9. Filter by date range: orderA backdated 10 days, others now. Range 2 days ago->tomorrow excludes A.
  const now = new Date();
  const twoDaysAgo = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000);
  const tomorrow = new Date(now.getTime() + 1 * 24 * 60 * 60 * 1000);
  const recent = await api.get(`/orders?startDate=${twoDaysAgo.toISOString().slice(0,10)}&endDate=${tomorrow.toISOString().slice(0,10)}`, h);
  check("T9 date range 2d->tomorrow excludes backdated A (total=3)", recent.data.pagination.total === 3, `got ${recent.data.pagination.total}`);

  // 9b. Date range 10+ days ago should include A
  const wide = await api.get("/orders?startDate=2020-01-01&endDate=2030-12-31", h);
  check("T9b wide date range includes all (4)", wide.data.pagination.total === 4);

  // 10. Sort ascending by createdAt
  const sortAsc = await api.get("/orders?sortBy=createdAt&sortOrder=asc&limit=100", h);
  const dates = sortAsc.data.orders.map(o => new Date(o.createdAt).getTime());
  check("T10 sort asc by createdAt is ordered", dates.every((d, i) => i === 0 || dates[i-1] <= d));

  // 11. Sort descending by totalAmount
  const sortTotalDesc = await api.get("/orders?sortBy=totalAmount&sortOrder=desc&limit=100", h);
  const totals = sortTotalDesc.data.orders.map(o => o.totalAmount);
  check("T11 sort desc by totalAmount", totals.every((t, i) => i === 0 || totals[i-1] >= t), `totals=${totals.join(",")}`);

  // 11b. Sort descending by createdAt via hyphen prefix
  const sortHyphenDesc = await api.get("/orders?sortBy=-createdAt&limit=100", h);
  const hyphenDates = sortHyphenDesc.data.orders.map(o => new Date(o.createdAt).getTime());
  check("T11b sort desc by -createdAt hyphen prefix", hyphenDates.every((d, i) => i === 0 || hyphenDates[i-1] >= d));

  // 11c. Invalid sort field with hyphen prefix rejected 400
  const badHyphenSort = await api.get("/orders?sortBy=-password", h);
  check("T11c invalid sortBy=-password rejected 400", badHyphenSort.status === 400);

  // 12. Combine search + filter
  const combined = await api.get("/orders?search=rahul&orderType=DINE_IN", h);
  check("T12 combined search+filter = 2", combined.data.pagination.total === 2, `got ${combined.data.pagination.total}`);

  // 13. Max pagination limit: limit=101 should 400
  const tooMany = await api.get("/orders?limit=101", h);
  check("T13 limit=101 rejected 400", tooMany.status === 400);
  const maxOk = await api.get("/orders?limit=100", h);
  check("T13b limit=100 allowed", maxOk.status === 200);

  // Invalid params
  const badPage = await api.get("/orders?page=0", h);
  check("T14 page=0 rejected 400", badPage.status === 400);
  const badLimit = await api.get("/orders?limit=0", h);
  check("T14b limit=0 rejected 400", badLimit.status === 400);
  const badStatus = await api.get("/orders?status=INVALID", h);
  check("T14c invalid status rejected 400", badStatus.status === 400);
  const badSort = await api.get("/orders?sortBy=password", h);
  check("T14d invalid sortBy rejected 400", badSort.status === 400);
  const badRange = await api.get("/orders?startDate=2030-01-01&endDate=2020-01-01", h);
  check("T14e startDate>endDate rejected 400", badRange.status === 400);
  const badDate = await api.get("/orders?startDate=notadate", h);
  check("T14f invalid date rejected 400", badDate.status === 400);

  // 15. minTotal/maxTotal filters
  const minTotal = await api.get("/orders?minTotal=30000", h);
  check("T15 minTotal=30000 includes A(30000),B(40000) = 2", minTotal.data.pagination.total === 2, `got ${minTotal.data.pagination.total}`);
  const maxTotal = await api.get("/orders?maxTotal=23000", h);
  check("T15b maxTotal=23000 includes B? no (40000), C(23000), D(15000) = 2", maxTotal.data.pagination.total === 2, `got ${maxTotal.data.pagination.total}`);

  // 16. createdBy filter
  const byCreator = await api.get(`/orders?createdBy=${user._id}`, h);
  check("T16 filter createdBy = 4", byCreator.data.pagination.total === 4, `got ${byCreator.data.pagination.total}`);

  // 17. Summary stats (includeSummary=true)
  const withSummary = await api.get("/orders?includeSummary=true", h);
  check("T17 summary present", withSummary.data.summary && typeof withSummary.data.summary.total === "number");
  check("T17b summary total = 4", withSummary.data.summary.total === 4);
  check("T17c summary pending = 4 (all PENDING)", withSummary.data.summary.pending === 4);

  // ===== Details tests =====
  // 18. Retrieve existing order, verify snapshots and no live menu price injection
  const detail = await api.get(`/orders/${orderA._id}`, h);
  check("T18 get existing order 200", detail.status === 200 && detail.data.order._id === orderA._id);
  check("T18b order has items with snapshots", detail.data.order.orderItems.length === 1);
  check("T18c itemName snapshot present", detail.data.order.orderItems[0].itemName === "ZZ List Pizza");
  check("T18d basePrice paise = 20000", detail.data.order.orderItems[0].basePrice === 20000);
  check("T18e unitPrice = 30000", detail.data.order.orderItems[0].unitPrice === 30000);
  check("T18f itemTotal = 30000", detail.data.order.orderItems[0].itemTotal === 30000);
  check("T18g customization snapshots present (2 groups)", detail.data.order.orderItems[0].selectedCustomizations.length === 2);
  check("T18h menuItemId is not a populated live object (snapshot only)", typeof detail.data.order.orderItems[0].menuItemId === "string");
  check("T18i financial summary total = 30000", detail.data.order.totalAmount === 30000);
  check("T18j customer info present", detail.data.order.customerName === "Rahul Sharma" && detail.data.order.customerPhone === "9876543210");
  check("T18k staff createdBy populated with name", detail.data.order.createdBy && detail.data.order.createdBy.name);

  // 19. Nonexistent order 404
  const notFound = await api.get(`/orders/${new mongoose.Types.ObjectId()}`, h);
  check("T19 nonexistent order 404", notFound.status === 404);

  // 20. Invalid ObjectId 400
  const badId = await api.get("/orders/badid", h);
  check("T20 invalid order id 400", badId.status === 400);

  // ===== Cross-restaurant isolation =====
  // Create a second restaurant + user + order directly, then ensure restaurant A cannot access it.
  const otherRes = await Restaurant.create({ name: "ZZ Other Restaurant", slug: "zz-other-test", phone: "0000000000", address: { street: "x", city: "y", state: "z", postalCode: "12345" }, isActive: true });
  const otherUser = await User.create({ name: "Other User", email: "other@test.local", password: "password123", role: "admin", restaurantId: otherRes._id, isActive: true });
  const otherSeq = await Sequence.findOneAndUpdate({ _id: otherRes._id }, { $inc: { orderCounter: 1 } }, { upsert: true, returnDocument: "after" });
  const otherOrder = await Order.create({
    restaurantId: otherRes._id,
    orderNumber: `ORD-${String(otherSeq.orderCounter).padStart(6, "0")}`,
    orderType: "DINE_IN", orderStatus: "PENDING", createdBy: otherUser._id,
    customerName: "Other Customer", customerPhone: "0000000000",
    orderItems: [{ menuItemId: new mongoose.Types.ObjectId(), itemName: "Other Item", quantity: 1, basePrice: 10000, unitPrice: 10000, customizationPrice: 0, itemTotal: 10000, selectedCustomizations: [] }],
    subtotal: 10000, totalAmount: 10000, currency: "INR",
  });
  cleanupIds.otherRestaurant = otherRes._id.toString();
  cleanupIds.otherOrder = otherOrder._id.toString();

  // 21. Restaurant A cannot GET the other restaurant's order (404)
  const crossGet = await api.get(`/orders/${otherOrder._id}`, h);
  check("T21 cross-restaurant GET returns 404", crossGet.status === 404, `got ${crossGet.status}`);

  // 22. Restaurant A list does not include the other restaurant's order
  const crossList = await api.get("/orders?limit=100", h);
  check("T22 cross-restaurant order not in list", !crossList.data.orders.some(o => o._id === otherOrder._id));

  // 23. Manipulated restaurantId in query is ignored (still scoped to token's restaurant)
  const manipulated = await api.get("/orders?restaurantId=" + otherRes._id, h);
  check("T23 query restaurantId ignored (still 4, not other)", manipulated.data.pagination.total === 4, `got ${manipulated.data.pagination.total}`);

  // ===== Snapshot integrity: update menu price, order unchanged =====
  await MenuItem.findByIdAndUpdate(item._id, { price: 999 }); // rupees
  const detailAfter = await api.get(`/orders/${orderA._id}`, h);
  check("T24 snapshot basePrice unchanged after menu price update", detailAfter.data.order.orderItems[0].basePrice === 20000);
  check("T25 snapshot itemTotal unchanged after menu price update", detailAfter.data.order.orderItems[0].itemTotal === 30000);

  // Cleanup
  await Order.deleteMany({ _id: { $in: [...cleanupIds.orders, cleanupIds.otherOrder].filter(Boolean) } });
  await MenuItem.deleteOne({ _id: cleanupIds.menuItem });
  await Order.deleteOne({ _id: cleanupIds.otherOrder });
  await User.deleteOne({ _id: otherUser._id });
  await Restaurant.deleteOne({ _id: otherRes._id });
  // Reset the other restaurant sequence to avoid affecting real data (delete the sequence doc we created)
  await Sequence.deleteOne({ _id: otherRes._id });

  console.log(`\nResults: ${passed} passed, ${failed} failed.`);
  await mongoose.disconnect();
  process.exit(failed > 0 ? 1 : 0);
}

main().catch(e => { console.error("TEST ERROR:", e.message); process.exit(1); });
