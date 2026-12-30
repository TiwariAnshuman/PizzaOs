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

const cleanupIds = { cashier: null, otherRest: null };

async function main() {
  await mongoose.connect(process.env.MONGO_URI);
  const { Restaurant, User, MenuItem, Order, Sequence } = await import("../src/models/index.js");

  const mainRest = await Restaurant.findOne();
  if (!mainRest) { console.error("No main restaurant"); process.exit(1); }
  const mainId = mainRest._id;

  // Idempotent pre-clean of test artifacts (ZZ / zz prefixes only).
  await Order.deleteMany({ customerName: /^ZZBILL / });
  await User.deleteMany({ email: /^zz-bill[^@]*@test\.local$/ });

  // Auth: admin (all), cashier (billing manage)
  const adminToken = await login(mainRest.slug, "admin@pizzaos.com", "1234567890123");
  const pw = "Password12345";
  const hash = await bcrypt.hash(pw, 10);
  const cashier = await User.create({ name: "ZZ Bill Cashier", email: "zz-bill-cashier@test.local", password: hash, role: "cashier", restaurantId: mainId, isActive: true });
  const cashierToken = await login(mainRest.slug, "zz-bill-cashier@test.local", pw);
  cleanupIds.cashier = cashier._id.toString();

  // Create a test order via staff creation
  const menuItem = await MenuItem.findOne();
  if (!menuItem) { console.error("No menu item"); process.exit(1); }

  // Create test order via API (staff order creation)
  const orderBody = {
    orderType: "DINE_IN",
    customer: { name: "ZZBILL Test Customer", phone: "9876543210" },
    fulfillmentType: "DINE_IN",
    items: @[@{ menuItemId: menuItem._id.toString(), quantity: 2 }]
  } | ConvertTo-Json -Depth 3;

  console.log("Test setup complete");
  console.log(`Admin token: ${adminToken.substring(0, 20)}...`);
  console.log(`Cashier token: ${cashierToken.substring(0, 20)}...`);
  console.log(`Restaurant ID: ${mainId}`);
  console.log(`Menu item ID: ${menuItem._id}`);

  // Test unauthenticated payment rejection
  const r1 = await api.post("/billing/payments", { orderId: "000000000000000000000000", amount: 100, method: "CASH" });
  check("Unauth payment rejected 401", r1.status === 401, `got ${r1.status}`);

  // Test cashier can record payment
  const r2 = await api.post("/billing/payments", { orderId: "000000000000000000000000", amount: 100, method: "CASH" }, auth(cashierToken));
  check("Cashier payment on nonexistent order returns 404", r2.status === 404, `got ${r2.status}`);

  console.log(`\nResults: ${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => { console.error(err); process.exit(1); });