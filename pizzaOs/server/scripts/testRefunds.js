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

  // Create a fresh order for this test run
  const menuRes = await fetch(`${API}/public/menu?restaurantSlug=pizzaos-varanasi`);
  const menuData = await menuRes.json();
  const item = menuData.items.find((i) => i.isAvailable && !i.name.startsWith("ZZ"));
  if (!item) throw new Error("No menu item found");

  const orderBody = {
    orderType: "DINE_IN",
    customer: { name: "ZZ Refund Test", phone: "9876543210" },
    fulfillmentType: "DINE_IN",
    items: [{ menuItemId: item._id, quantity: 1 }],
  };
  const orderRes = await apiReq("POST", "/orders", { body: orderBody, token });
  if (orderRes.status !== 201) throw new Error(`Order creation failed: ${orderRes.status}`);
  const orderId = orderRes.data.order._id;
  const orderTotal = orderRes.data.order.totalAmount;
  console.log(`Created fresh order: ${orderRes.data.order.orderNumber} total: ${orderTotal}`);

  // Record a payment for the order
  const payRes = await apiReq("POST", "/billing/payments", {
    body: { orderId, amount: orderTotal, method: "CASH", notes: "Refund test payment" },
    token,
  });
  if (payRes.status !== 201) throw new Error(`Payment failed: ${payRes.status}`);
  const paymentId = payRes.data.payment._id;
  console.log(`Recorded fresh payment: ${paymentId}\n`);

  console.log(`Payment ID: ${paymentId}, Order Total: ${orderTotal}\n`);

  // TEST 1: Partial refund payment status
  console.log("=== TEST 1: Partial refund payment status ===");
  const refundAmount1 = Math.floor(orderTotal * 0.3); // 30% refund
  const createRef1 = await apiReq("POST", "/billing/refunds", {
    body: { paymentId, orderId, amount: refundAmount1, reason: "Partial refund test", notes: "Test 1" },
    token,
  });
  check("Create partial refund 201", createRef1.status === 201, `got ${createRef1.status}`);
  const refundId1 = createRef1.data.refund?._id;

  // Process refund as succeeded
  const procRef1 = await apiReq("PATCH", `/billing/refunds/${refundId1}/process`, {
    body: { status: "SUCCEEDED", refundMethod: "MANUAL" },
    token,
  });
  check("Process refund succeeded 200", procRef1.status === 200, `got ${procRef1.status}`);

  // Check order payment status is PARTIALLY_REFUNDED
  const summaryRes = await apiReq("GET", `/billing/orders/${orderId}/summary`, { token });
  const orderStatus = summaryRes.data.summary?.paymentStatus;
  check("Order paymentStatus is PARTIALLY_REFUNDED", orderStatus === "PARTIALLY_REFUNDED", `got ${orderStatus}`);
  console.log(`Order paymentStatus: ${orderStatus}, totalRefunded: ${summaryRes.data.summary?.totalRefunded}`);

  // TEST 2: Multiple partial refunds
  console.log("\n=== TEST 2: Multiple partial refunds ===");
  const refundableBefore = await apiReq("GET", `/billing/refunds/refundable/${paymentId}`, { token });
  const refundableBeforeAmt = refundableBefore.data.refundableAmount;
  check("Refundable amount before 2nd refund > 0", refundableBeforeAmt > 0, `got ${refundableBeforeAmt}`);

  const refundAmount2 = Math.min(refundableBeforeAmt, Math.floor(orderTotal * 0.3));
  const createRef2 = await apiReq("POST", "/billing/refunds", {
    body: { paymentId, orderId, amount: refundAmount2, reason: "Second partial refund", notes: "Test 2" },
    token,
  });
  check("Create second partial refund 201", createRef2.status === 201, `got ${createRef2.status}`);
  const refundId2 = createRef2.data.refund?._id;

  const procRef2 = await apiReq("PATCH", `/billing/refunds/${refundId2}/process`, {
    body: { status: "SUCCEEDED", refundMethod: "MANUAL" },
    token,
  });
  check("Process second refund succeeded 200", procRef2.status === 200, `got ${procRef2.status}`);

  const refundableAfter = await apiReq("GET", `/billing/refunds/refundable/${paymentId}`, { token });
  const refundableAfterAmt = refundableAfter.data.refundableAmount;
  check("Refundable amount decreased", refundableAfterAmt < refundableBeforeAmt, `before: ${refundableBeforeAmt}, after: ${refundableAfterAmt}`);
  check("Refundable amount >= 0", refundableAfterAmt >= 0, `got ${refundableAfterAmt}`);
  console.log(`Refundable before: ${refundableBeforeAmt}, after: ${refundableAfterAmt}`);

  // TEST 3: Refundable amount calculation
  console.log("\n=== TEST 3: Refundable amount calculation ===");
  const refundableCalc = await apiReq("GET", `/billing/refunds/refundable/${paymentId}`, { token });
  check("Refundable amount endpoint 200", refundableCalc.status === 200, `got ${refundableCalc.status}`);
  check("Refundable amount matches payment - totalRefunded",
    refundableCalc.data.refundableAmount === Math.max(0, refundableCalc.data.paymentAmount - refundableCalc.data.totalRefunded),
    `paymentAmount: ${refundableCalc.data.paymentAmount}, totalRefunded: ${refundableCalc.data.totalRefunded}, refundable: ${refundableCalc.data.refundableAmount}`
  );
  console.log(`Payment amount: ${refundableCalc.data.paymentAmount}, Total refunded: ${refundableCalc.data.totalRefunded}, Refundable: ${refundableCalc.data.refundableAmount}`);

  // Verify payment-level totalRefunded field exists (fetch fresh after all tests)
  const paymentRes = await apiReq("GET", `/billing/payments/${paymentId}`, { token });
  const finalSummary = await apiReq("GET", `/billing/orders/${orderId}/summary`, { token });
  check("Payment has totalRefunded field", paymentRes.data.payment.totalRefunded !== undefined, `got ${JSON.stringify(paymentRes.data.payment)}`);
  check("Payment totalRefunded matches order totalRefunded",
    paymentRes.data.payment.totalRefunded === finalSummary.data.summary.totalRefunded,
    `payment.totalRefunded: ${paymentRes.data.payment.totalRefunded}, order.totalRefunded: ${finalSummary.data.summary.totalRefunded}`
  );
  check("Order totalRefunded equals payment totalRefunded",
    finalSummary.data.summary.totalRefunded === paymentRes.data.payment.totalRefunded,
    `order.totalRefunded: ${finalSummary.data.summary.totalRefunded}, payment.totalRefunded: ${paymentRes.data.payment.totalRefunded}`
  );
  check("Order totalRefunded equals sum of succeeded refunds",
    finalSummary.data.summary.totalRefunded === 2 * refundAmount1,
    `order.totalRefunded: ${finalSummary.data.summary.totalRefunded}, expected: ${2 * refundAmount1}`
  );

  console.log(`\nResults: ${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => { console.error(err); process.exit(1); });
