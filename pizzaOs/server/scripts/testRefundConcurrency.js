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
    customer: { name: "ZZ Refund Concurrency Test", phone: "9876543210" },
    fulfillmentType: "DINE_IN",
    items: [{ menuItemId: item._id, quantity: 1 }],
  };
  const orderRes = await apiReq("POST", "/orders", { body: orderBody, token });
  if (orderRes.status !== 201) throw new Error(`Order creation failed: ${orderRes.status}`);
  const orderId = orderRes.data.order._id;
  const orderTotal = orderRes.data.order.totalAmount;
  console.log(`Created order: ${orderRes.data.order.orderNumber} total: ${orderTotal}`);

  const payRes = await apiReq("POST", "/billing/payments", {
    body: { orderId, amount: orderTotal, method: "CASH", notes: "Refund concurrency test payment" },
    token,
  });
  if (payRes.status !== 201) throw new Error(`Payment failed: ${payRes.status}`);
  const paymentId = payRes.data.payment._id;
  console.log(`Recorded payment: ${paymentId}\n`);

  // Fire 5 concurrent refunds, each requesting half the payment amount
  // Payment is 19900. 5 * (half of 19900) = 5 * 9950 = 49750 > 19900
  // So at most 2 refunds should succeed, the rest should fail
  const halfAmount = Math.floor(orderTotal / 2); // 9950
  console.log(`Refunding ${halfAmount} paise concurrently x5 (payment: ${orderTotal})`);

  const refundBody = {
    paymentId,
    orderId,
    amount: halfAmount,
    reason: "Concurrent refund test",
    notes: "Concurrency test",
  };

  const promises = Array.from({ length: 5 }).map(async (_, i) => {
    try {
      const res = await fetch(`${API}/billing/refunds`, {
        method: "POST",
        headers: { ...auth(token), "Content-Type": "application/json" },
        body: JSON.stringify(refundBody),
      });
      const data = await res.json();
      return { success: res.ok && data.success, status: res.status, id: i, refundId: data.refund?._id };
    } catch (e) {
      return { success: false, status: 0, id: i, error: e.message };
    }
  });

  const results = await Promise.all(promises);
  const successCount = results.filter((r) => r.success).length;
  const failCount = results.filter((r) => !r.success).length;

  console.log("\n=== Concurrent Refund Creation Results ===");
  results.forEach((r) => {
    console.log(`Request ${r.id}: success=${r.success} status=${r.status}`);
  });
  console.log(`Successful: ${successCount}, Failed: ${failCount}`);

  // Check that at most 1 refund can succeed (2 * 9950 = 19900 = full payment)
  // Actually, since we're creating PENDING refunds, all 5 could succeed at creation
  // because PENDING refunds reserve the balance. But the total should not exceed the payment.
  const totalRefunded = successCount * halfAmount;
  check("Total refund amount does not exceed payment amount",
    totalRefunded <= orderTotal,
    `created: ${totalRefunded}, payment: ${orderTotal}`
  );

  // Now process all successful refunds and check order totals
  for (const r of results) {
    if (r.success) {
      await apiReq("PATCH", `/billing/refunds/${r.refundId}/process`, {
        body: { status: "SUCCEEDED", refundMethod: "MANUAL" },
        token,
      });
    }
  }

  // Check final state
  const summaryRes = await apiReq("GET", `/billing/orders/${orderId}/summary`, { token });
  const summary = summaryRes.data.summary;
  console.log(`\nFinal order totalRefunded: ${summary.totalRefunded}, paymentStatus: ${summary.paymentStatus}`);

  check("Order totalRefunded does not exceed totalPaid",
    summary.totalRefunded <= summary.totalPaid,
    `totalRefunded: ${summary.totalRefunded}, totalPaid: ${summary.totalPaid}`
  );
  check("Order totalRefunded <= order totalAmount",
    summary.totalRefunded <= orderTotal,
    `totalRefunded: ${summary.totalRefunded}, orderTotal: ${orderTotal}`
  );

  // Check payment-level totalRefunded
  const paymentRes = await apiReq("GET", `/billing/payments/${paymentId}`, { token });
  const payment = paymentRes.data.payment;
  console.log(`Payment totalRefunded: ${payment.totalRefunded}`);

  check("Payment totalRefunded does not exceed payment amount",
    payment.totalRefunded <= orderTotal,
    `payment.totalRefunded: ${payment.totalRefunded}, payment.amount: ${orderTotal}`
  );
  check("Payment totalRefunded equals order totalRefunded",
    payment.totalRefunded === summary.totalRefunded,
    `payment.totalRefunded: ${payment.totalRefunded}, order.totalRefunded: ${summary.totalRefunded}`
  );

  console.log(`\nResults: ${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => { console.error(err); process.exit(1); });
