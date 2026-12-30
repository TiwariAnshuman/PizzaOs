const API = "http://localhost:5000/api";

let passed = 0;
let failed = 0;
const check = (name, cond, detail = "") => {
  if (cond) { passed++; console.log(`PASS: ${name} ${detail}`); }
  else { failed++; console.log(`FAIL: ${name} ${detail}`); }
};

const auth = (t) => ({ Authorization: `Bearer ${t}` });

const apiReq = async (method, path, { body, token } = {}) => {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...(token ? auth(token) : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
};

const login = async (slug, email, password) => {
  const r = await apiReq("POST", "/auth/login", { body: { restaurantSlug: slug, email, password } });
  if (r.status !== 200 || !r.data.accessToken) throw new Error(`login failed: ${r.status} ${JSON.stringify(r.data)}`);
  return r.data.accessToken;
};

async function main() {
  const token = await login("pizzaos-varanasi", "admin@pizzaos.com", "1234567890123");
  console.log("Admin logged in\n");

  // Create a fresh order
  const menuRes = await fetch(`${API}/public/menu?restaurantSlug=pizzaos-varanasi`);
  const menuData = await menuRes.json();
  const item = menuData.items.find((i) => i.isAvailable && !i.name.startsWith("ZZ"));
  if (!item) throw new Error("No menu item found");

  const orderBody = {
    orderType: "DINE_IN",
    customer: { name: "ZZ Multi-Payment Test", phone: "9876543210" },
    fulfillmentType: "DINE_IN",
    items: [{ menuItemId: item._id, quantity: 1 }],
  };
  const orderRes = await apiReq("POST", "/orders", { body: orderBody, token });
  if (orderRes.status !== 201) throw new Error(`Order creation failed: ${orderRes.status}`);
  const orderId = orderRes.data.order._id;
  const orderTotal = orderRes.data.order.totalAmount;
  console.log(`Created order: ${orderRes.data.order.orderNumber} total: ${orderTotal}`);
  check("Order total is ~19900 (1 item)", orderTotal === 19900, `got ${orderTotal}`);

  // Record two payments: A=60% and B=40%
  const paymentA = Math.floor(orderTotal * 0.6); // 11940
  const paymentB = orderTotal - paymentA; // 7960

  const payResA = await apiReq("POST", "/billing/payments", {
    body: { orderId, amount: paymentA, method: "CASH", notes: "Payment A" },
    token,
  });
  check("Payment A created 201", payResA.status === 201, `got ${payResA.status}`);
  const paymentIdA = payResA.data.payment._id;

  const payResB = await apiReq("POST", "/billing/payments", {
    body: { orderId, amount: paymentB, method: "UPI", notes: "Payment B" },
    token,
  });
  check("Payment B created 201", payResB.status === 201, `got ${payResB.status}`);
  const paymentIdB = payResB.data.payment._id;

  console.log(`Payment A: ${paymentA}, Payment B: ${paymentB}\n`);

  // Refund ₹100 from Payment A
  console.log("=== Refund ₹100 from Payment A ===");
  const refundARes = await apiReq("POST", "/billing/refunds", {
    body: { paymentId: paymentIdA, orderId, amount: 10000, reason: "Refund from A" },
    token,
  });
  check("Create refund from A 201", refundARes.status === 201, `got ${refundARes.status}`);
  const procARes = await apiReq("PATCH", `/billing/refunds/${refundARes.data.refund._id}/process`, {
    body: { status: "SUCCEEDED", refundMethod: "MANUAL" },
    token,
  });
  check("Process refund from A 200", procARes.status === 200, `got ${procARes.status}`);

  // Refund ₹50 from Payment B
  console.log("\n=== Refund ₹50 from Payment B ===");
  const refundBRes = await apiReq("POST", "/billing/refunds", {
    body: { paymentId: paymentIdB, orderId, amount: 5000, reason: "Refund from B" },
    token,
  });
  check("Create refund from B 201", refundBRes.status === 201, `got ${refundBRes.status}`);
  const procBRes = await apiReq("PATCH", `/billing/refunds/${refundBRes.data.refund._id}/process`, {
    body: { status: "SUCCEEDED", refundMethod: "MANUAL" },
    token,
  });
  check("Process refund from B 200", procBRes.status === 200, `got ${procBRes.status}`);

  // Verify payment-level totals
  console.log("\n=== Verify Payment-Level Totals ===");
  const payResA2 = await apiReq("GET", `/billing/payments/${paymentIdA}`, { token });
  const payResB2 = await apiReq("GET", `/billing/payments/${paymentIdB}`, { token });
  check("Payment A.totalRefunded = 10000", payResA2.data.payment.totalRefunded === 10000, `got ${payResA2.data.payment.totalRefunded}`);
  check("Payment B.totalRefunded = 5000", payResB2.data.payment.totalRefunded === 5000, `got ${payResB2.data.payment.totalRefunded}`);

  // Verify order-level total
  const summaryRes = await apiReq("GET", `/billing/orders/${orderId}/summary`, { token });
  check("Order.totalRefunded = 15000", summaryRes.data.summary.totalRefunded === 15000, `got ${summaryRes.data.summary.totalRefunded}`);
  check("Order paymentStatus = PARTIALLY_REFUNDED", summaryRes.data.summary.paymentStatus === "PARTIALLY_REFUNDED", `got ${summaryRes.data.summary.paymentStatus}`);

  // Verify no individual payment.totalRefunded equals the order aggregate
  check("Payment A.totalRefunded != Order.totalRefunded (payment-specific)",
    payResA2.data.payment.totalRefunded !== summaryRes.data.summary.totalRefunded,
    `A: ${payResA2.data.payment.totalRefunded}, order: ${summaryRes.data.summary.totalRefunded}`
  );
  check("Payment B.totalRefunded != Order.totalRefunded (payment-specific)",
    payResB2.data.payment.totalRefunded !== summaryRes.data.summary.totalRefunded,
    `B: ${payResB2.data.payment.totalRefunded}, order: ${summaryRes.data.summary.totalRefunded}`
  );

  // Verify remaining refundable amounts
  const refundableA = await apiReq("GET", `/billing/refunds/refundable/${paymentIdA}`, { token });
  const refundableB = await apiReq("GET", `/billing/refunds/refundable/${paymentIdB}`, { token });
  check("Payment A refundable = 1940 (11940-10000)", refundableA.data.refundableAmount === 1940, `got ${refundableA.data.refundableAmount}`);
  check("Payment B refundable = 2960 (7960-5000)", refundableB.data.refundableAmount === 2960, `got ${refundableB.data.refundableAmount}`);

  // Verify refunds across both payments cannot exceed overall paid amount
  const excessRefRes = await apiReq("POST", "/billing/refunds", {
    body: { paymentId: paymentIdA, orderId, amount: 99999, reason: "Excess test" },
    token,
  });
  check("Excess refund on A rejected 400", excessRefRes.status === 400, `got ${excessRefRes.status}`);

  console.log(`\nResults: ${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => { console.error(err); process.exit(1); });
