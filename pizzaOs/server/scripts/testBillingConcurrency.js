const API = "http://localhost:5000/api";

let passed = 0;
let failed = 0;
const check = (name, cond, detail = "") => {
  if (cond) { passed++; console.log(`PASS: ${name} ${detail}`); }
  else { failed++; console.log(`FAIL: ${name} ${detail}`); }
};

const auth = (t) => ({ Authorization: `Bearer ${t}` });

const login = async (slug, email, password) => {
  const res = await fetch(`${API}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ restaurantSlug: slug, email, password }),
  });
  const data = await res.json();
  if (!data.accessToken) throw new Error(`Login failed: ${res.status} ${JSON.stringify(data)}`);
  return data.accessToken;
};

async function main() {
  const adminToken = await login("pizzaos-varanasi", "admin@pizzaos.com", "1234567890123");
  console.log("Admin logged in");

  // Create an order
  const menuRes = await fetch(`${API}/public/menu?restaurantSlug=pizzaos-varanasi`);
  const menuData = await menuRes.json();
  const item = menuData.items.find((i) => i.isAvailable && !i.name.startsWith("ZZ"));
  const itemId = item._id;
  console.log(`Using menu item: ${itemId} (${item.name}) price: ${item.price}`);

  const orderBody = {
    orderType: "DINE_IN",
    customer: { name: "ZZBILL Concurrency Test", phone: "9876543210" },
    fulfillmentType: "DINE_IN",
    items: [{ menuItemId: itemId, quantity: 2 }],
  };

  const orderRes = await fetch(`${API}/orders`, {
    method: "POST",
    headers: { ...auth(adminToken), "Content-Type": "application/json" },
    body: JSON.stringify(orderBody),
  });
  const orderData = await orderRes.json();
  const orderId = orderData.order._id;
  const orderNum = orderData.order.orderNumber;
  const orderTotal = orderData.order.totalAmount;
  console.log(`Order: ${orderNum} (${orderId}) total: ${orderTotal} paise`);

  // Fire 5 concurrent full-amount payments
  const paymentBody = {
    orderId,
    amount: orderTotal,
    method: "CASH",
    notes: "Concurrency test",
    idempotencyKey: `conc-${Date.now()}`,
  };

  const promises = Array.from({ length: 5 }).map(async (_, i) => {
    try {
      const res = await fetch(`${API}/billing/payments`, {
        method: "POST",
        headers: { ...auth(adminToken), "Content-Type": "application/json" },
        body: JSON.stringify({ ...paymentBody, idempotencyKey: `conc-${Date.now()}-${i}` }),
      });
      const data = await res.json();
      return { success: res.ok && data.success, status: res.status, id: i, paymentId: data.payment?._id };
    } catch (e) {
      return { success: false, status: 0, id: i, error: e.message };
    }
  });

  const results = await Promise.all(promises);
  const successCount = results.filter((r) => r.success).length;
  const failCount = results.filter((r) => !r.success).length;

  console.log("\n=== Concurrency Test Results ===");
  results.forEach((r) => {
    console.log(`Request ${r.id}: success=${r.success} status=${r.status}`);
  });
  console.log(`Successful: ${successCount}, Failed: ${failCount}`);

  // Verify order state
  const summaryRes = await fetch(`${API}/billing/orders/${orderId}/summary`, {
    headers: auth(adminToken),
  });
  const summaryData = await summaryRes.json();
  console.log(`\nOrder totalAmount: ${summaryData.summary.totalAmount}`);
  console.log(`Order totalPaid: ${summaryData.summary.totalPaid}`);
  console.log(`Order paymentStatus: ${summaryData.summary.paymentStatus}`);
  console.log(`Order paymentCount: ${summaryData.summary.paymentCount}`);

  // Assertions
  check("Exactly 1 payment succeeded", successCount === 1, `got ${successCount}`);
  check("totalPaid equals order total", summaryData.summary.totalPaid === orderTotal, `got ${summaryData.summary.totalPaid}`);
  check("Exactly 1 payment record", summaryData.summary.paymentCount === 1, `got ${summaryData.summary.paymentCount}`);

  // Verify no orphaned payment records
  const paymentsRes = await fetch(`${API}/billing/orders/${orderId}/payments`, {
    headers: auth(adminToken),
  });
  const paymentsData = await paymentsRes.json();
  const completedCount = paymentsData.payments.filter((p) => p.status === "COMPLETED").length;
  check("All payment records are COMPLETED", completedCount === 1, `got ${completedCount}`);

  console.log(`\nResults: ${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => { console.error(err); process.exit(1); });