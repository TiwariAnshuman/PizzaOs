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

  // Create a fresh order and payment for correction testing
  const menuRes = await fetch(`${API}/public/menu?restaurantSlug=pizzaos-varanasi`);
  const menuData = await menuRes.json();
  const item = menuData.items.find((i) => i.isAvailable && !i.name.startsWith("ZZ"));
  if (!item) throw new Error("No menu item found");

  const orderBody = {
    orderType: "DINE_IN",
    customer: { name: "ZZ Correction Test", phone: "9876543210" },
    fulfillmentType: "DINE_IN",
    items: [{ menuItemId: item._id, quantity: 1 }],
  };
  const orderRes = await apiReq("POST", "/orders", { body: orderBody, token });
  if (orderRes.status !== 201) throw new Error(`Order creation failed: ${orderRes.status}`);
  const orderId = orderRes.data.order._id;
  const orderTotal = orderRes.data.order.totalAmount;
  console.log(`Created order: ${orderRes.data.order.orderNumber} total: ${orderTotal}`);

  const payRes = await apiReq("POST", "/billing/payments", {
    body: { orderId, amount: orderTotal, method: "CASH", notes: "Correction test payment", transactionRef: "TXN-ORIG-001" },
    token,
  });
  if (payRes.status !== 201) throw new Error(`Payment failed: ${payRes.status}`);
  const paymentId = payRes.data.payment._id;
  console.log(`Recorded payment: ${paymentId}\n`);

  // TEST: Create a payment correction (change method)
  console.log("=== Payment Correction Test ===");
  const correctionRes = await apiReq("POST", `/billing/payments/${paymentId}/corrections`, {
    body: {
      paymentId,
      orderId,
      correctionType: "METHOD",
      fieldName: "method",
      previousValue: "CASH",
      correctedValue: "CARD",
      reason: "Correct payment method per customer request",
      notes: "Correction test",
    },
    token,
  });
  check("Create correction 201", correctionRes.status === 201, `got ${correctionRes.status}`);
  const correctionId = correctionRes.data.correction?._id;

  // Verify correction was applied to payment
  const paymentAfterRes = await apiReq("GET", `/billing/payments/${paymentId}`, { token });
  check("Payment method changed to CARD", paymentAfterRes.data.payment.method === "CARD", `got ${paymentAfterRes.data.payment.method}`);

  // Verify correction history
  const historyRes = await apiReq("GET", `/billing/payments/${paymentId}/corrections`, { token });
  check("Correction history 200", historyRes.status === 200, `got ${historyRes.status}`);
  check("Correction history contains the new correction",
    historyRes.data.corrections.length >= 1 &&
    historyRes.data.corrections[0].previousValue === "CASH" &&
    historyRes.data.corrections[0].correctedValue === "CARD",
    `got ${historyRes.data.corrections.length} entries`
  );
  check("Correction history entries are audit-complete",
    historyRes.data.corrections.every((c) => c.correctionNumber && c.fieldName && c.reason),
    "all entries have correctionNumber, fieldName, reason"
  );

  // TEST: Amount correction should be rejected
  console.log("\n=== Amount Correction Rejection Test ===");
  const amountCorrRes = await apiReq("POST", `/billing/payments/${paymentId}/corrections`, {
    body: {
      paymentId,
      orderId,
      correctionType: "METHOD",
      fieldName: "amount",
      previousValue: String(orderTotal),
      correctedValue: "1",
      reason: "Attempt to change amount",
    },
    token,
  });
  check("Amount correction rejected 400", amountCorrRes.status === 400, `got ${amountCorrRes.status}`);

  // TEST: Payment amount should not change after correction attempts
  const paymentFinalRes = await apiReq("GET", `/billing/payments/${paymentId}`, { token });
  check("Payment amount unchanged after correction attempts", paymentFinalRes.data.payment.amount === orderTotal, `got ${paymentFinalRes.data.payment.amount}`);

  console.log(`\nResults: ${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => { console.error(err); process.exit(1); });
