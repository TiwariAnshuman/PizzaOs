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

  // Create a fresh order and payment
  const menuRes = await fetch(`${API}/public/menu?restaurantSlug=pizzaos-varanasi`);
  const menuData = await menuRes.json();
  const item = menuData.items.find((i) => i.isAvailable && !i.name.startsWith("ZZ"));
  if (!item) throw new Error("No menu item found");

  const orderBody = {
    orderType: "DINE_IN",
    customer: { name: "ZZ Idempotency Test", phone: "9876543210" },
    fulfillmentType: "DINE_IN",
    items: [{ menuItemId: item._id, quantity: 1 }],
  };
  const orderRes = await apiReq("POST", "/orders", { body: orderBody, token });
  const orderId = orderRes.data.order._id;
  const orderTotal = orderRes.data.order.totalAmount;
  console.log(`Created order: ${orderRes.data.order.orderNumber} total: ${orderTotal}`);

  const payRes = await apiReq("POST", "/billing/payments", {
    body: { orderId, amount: orderTotal, method: "CASH", notes: "Idempotency test" },
    token,
  });
  const paymentId = payRes.data.payment._id;
  console.log(`Recorded payment: ${paymentId}\n`);

  // TEST 1: Idempotency - duplicate refund creation with same key
  console.log("=== TEST 1: Idempotency ===");
  const idempotencyKey = `test-idem-${Date.now()}`;
  const refundBody = {
    paymentId,
    orderId,
    amount: 5000,
    reason: "Idempotency test",
    idempotencyKey,
  };

  const r1 = await apiReq("POST", "/billing/refunds", { body: refundBody, token });
  check("First refund creation 201", r1.status === 201, `got ${r1.status}`);
  const refundId1 = r1.data.refund?._id;

  const r2 = await apiReq("POST", "/billing/refunds", { body: refundBody, token });
  check("Duplicate refund with same key returns existing", r2.status === 201, `got ${r2.status}`);
  check("Duplicate returns same refund ID", r2.data.refund?._id === refundId1, `first: ${refundId1}, second: ${r2.data.refund?._id}`);

  // Verify only one refund exists with this idempotency key
  const refundsRes = await apiReq("GET", `/billing/refunds`, { token });
  const keyRefunds = refundsRes.data.refunds.filter((r) => r.idempotencyKey === idempotencyKey);
  check("Only one refund with idempotency key", keyRefunds.length === 1, `got ${keyRefunds.length}`);

  // TEST 2: Cannot process a refund twice
  console.log("\n=== TEST 2: Cannot process twice ===");
  const proc1 = await apiReq("PATCH", `/billing/refunds/${refundId1}/process`, {
    body: { status: "SUCCEEDED", refundMethod: "MANUAL" },
    token,
  });
  check("First process 200", proc1.status === 200, `got ${proc1.status}`);

  const proc2 = await apiReq("PATCH", `/billing/refunds/${refundId1}/process`, {
    body: { status: "SUCCEEDED", refundMethod: "MANUAL" },
    token,
  });
  check("Second process rejected 409", proc2.status === 409, `got ${proc2.status}`);

  // TEST 3: Cancelled refund cannot be processed
  console.log("\n=== TEST 3: Cancelled refund cannot be processed ===");
  const cancelRefBody = {
    paymentId,
    orderId,
    amount: 3000,
    reason: "Cancel test",
  };
  const c1 = await apiReq("POST", "/billing/refunds", { body: cancelRefBody, token });
  check("Create refund for cancel test 201", c1.status === 201, `got ${c1.status}`);
  const cancelRefId = c1.data.refund._id;

  const canc = await apiReq("PATCH", `/billing/refunds/${cancelRefId}/cancel`, {
    body: { cancelReason: "Test cancel" },
    token,
  });
  check("Cancel refund 200", canc.status === 200, `got ${canc.status}`);
  check("Cancelled refund status is CANCELLED", canc.data.refund?.status === "CANCELLED", `got ${canc.data.refund?.status}`);

  const procCancelled = await apiReq("PATCH", `/billing/refunds/${cancelRefId}/process`, {
    body: { status: "SUCCEEDED", refundMethod: "MANUAL" },
    token,
  });
  check("Cannot process cancelled refund 409", procCancelled.status === 409, `got ${procCancelled.status}`);

  // TEST 4: Failed refund releases reservation exactly once
  console.log("\n=== TEST 4: Failed refund releases reservation ===");
  const failRefBody = {
    paymentId,
    orderId,
    amount: 4000,
    reason: "Fail test",
  };
  const f1 = await apiReq("POST", "/billing/refunds", { body: failRefBody, token });
  check("Create refund for fail test 201", f1.status === 201, `got ${f1.status}`);
  const failRefId = f1.data.refund._id;

  // State: 5000 SUCCEEDED (totalRefunded=5000), 3000 CANCELLED (reservation released)
  // After creating 4000 PENDING: pendingRefundTotal=4000
  // Refundable before fail = 19900 - 5000 (succeeded) - 4000 (pending) = 10900
  const refundableBeforeFail = await apiReq("GET", `/billing/refunds/refundable/${paymentId}`, { token });
  check("Refundable before fail = 10900 (19900 - 5000 succeeded - 4000 pending)",
    refundableBeforeFail.data.refundableAmount === 10900,
    `got ${refundableBeforeFail.data.refundableAmount}, expected 10900`
  );

  const procFail = await apiReq("PATCH", `/billing/refunds/${failRefId}/process`, {
    body: { status: "FAILED", failureReason: "Test failure" },
    token,
  });
  check("Process to FAILED 200", procFail.status === 200, `got ${procFail.status}`);

  // After fail: 4000 reservation released, pendingRefundTotal=0
  // Refundable after fail = 19900 - 5000 (succeeded) - 0 (pending) = 14900
  const refundableAfterFail = await apiReq("GET", `/billing/refunds/refundable/${paymentId}`, { token });
  check("Refundable after fail = 14900 (reservation released)",
    refundableAfterFail.data.refundableAmount === 14900,
    `got ${refundableAfterFail.data.refundableAmount}, expected 14900`
  );

  // Verify reservation released exactly once: check pendingRefundTotal is 0
  const payAfterFail = await apiReq("GET", `/billing/payments/${paymentId}`, { token });
  check("Payment.pendingRefundTotal = 0 after fail (released exactly once)",
    payAfterFail.data.payment.pendingRefundTotal === 0,
    `got ${payAfterFail.data.payment.pendingRefundTotal}`
  );
  check("Payment.totalRefunded = 5000 (only the succeeded refund)",
    payAfterFail.data.payment.totalRefunded === 5000,
    `got ${payAfterFail.data.payment.totalRefunded}`
  );

  // TEST 5: Cross-restaurant payment cannot be refunded
  console.log("\n=== TEST 5: Cross-restaurant isolation ===");
  // Try to refund a payment from a different restaurant (use admin@pizzaos.com which is for pizzaos-varanasi)
  // We can't easily create a cross-restaurant payment without a second restaurant, so we test
  // that a random/invalid payment ID is rejected
  const crossRef = await apiReq("POST", "/billing/refunds", {
    body: { paymentId: "000000000000000000000000", orderId, amount: 1000, reason: "Cross test" },
    token,
  });
  check("Invalid payment ID rejected 400/404", crossRef.status === 400 || crossRef.status === 404, `got ${crossRef.status}`);

  console.log(`\nResults: ${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => { console.error(err); process.exit(1); });
