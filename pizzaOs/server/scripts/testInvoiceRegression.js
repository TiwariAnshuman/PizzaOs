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

  // Create a fresh order and payment for invoice testing
  const menuRes = await fetch(`${API}/public/menu?restaurantSlug=pizzaos-varanasi`);
  const menuData = await menuRes.json();
  const item = menuData.items.find((i) => i.isAvailable && !i.name.startsWith("ZZ"));
  if (!item) throw new Error("No menu item found");

  const orderBody = {
    orderType: "DINE_IN",
    customer: { name: "ZZ Invoice Test", phone: "9876543210" },
    fulfillmentType: "DINE_IN",
    items: [{ menuItemId: item._id, quantity: 1 }],
  };
  const orderRes = await apiReq("POST", "/orders", { body: orderBody, token });
  if (orderRes.status !== 201) throw new Error(`Order creation failed: ${orderRes.status}`);
  const orderId = orderRes.data.order._id;
  const orderTotal = orderRes.data.order.totalAmount;
  console.log(`Created order: ${orderRes.data.order.orderNumber} total: ${orderTotal}`);

  // Record payment
  const payRes = await apiReq("POST", "/billing/payments", {
    body: { orderId, amount: orderTotal, method: "CASH", notes: "Invoice test payment" },
    token,
  });
  if (payRes.status !== 201) throw new Error(`Payment failed: ${payRes.status}`);
  console.log(`Recorded payment: ${payRes.data.payment._id}\n`);

  // TEST 1: Invoice generation
  console.log("=== Invoice Generation ===");
  const createInvRes = await apiReq("POST", "/billing/invoices", {
    body: { orderId },
    token,
  });
  check("Create invoice 201", createInvRes.status === 201, `got ${createInvRes.status}`);
  const invoiceId = createInvRes.data.invoice?._id;
  check("Invoice number generated", createInvRes.data.invoice?.invoiceNumber?.startsWith("pizzaos-varanasi-"), `got ${createInvRes.data.invoice?.invoiceNumber}`);

  // TEST 2: Duplicate invoice prevention
  const dupInvRes = await apiReq("POST", "/billing/invoices", {
    body: { orderId },
    token,
  });
  check("Duplicate invoice rejected 409", dupInvRes.status === 409, `got ${dupInvRes.status}`);

  // TEST 3: Invoice retrieval
  const getInvRes = await apiReq("GET", `/billing/invoices/${invoiceId}`, { token });
  check("Get invoice 200", getInvRes.status === 200, `got ${getInvRes.status}`);
  check("Invoice total matches order", getInvRes.data.invoice?.totalAmount === orderTotal, `got ${getInvRes.data.invoice?.totalAmount}`);

  // TEST 4: Invoice print
  const printInvRes = await apiReq("GET", `/billing/invoices/${invoiceId}/print`, { token });
  check("Invoice print 200", printInvRes.status === 200, `got ${printInvRes.status}`);

  // TEST 5: Invoice void
  const voidInvRes = await apiReq("PATCH", `/billing/invoices/${invoiceId}/void`, {
    body: { voidReason: "Test void" },
    token,
  });
  check("Void invoice 200", voidInvRes.status === 200, `got ${voidInvRes.status}`);
  check("Invoice status VOIDED", voidInvRes.data.invoice?.status === "VOIDED", `got ${voidInvRes.data.invoice?.status}`);

  // TEST 6: Invoice list
  const listInvRes = await apiReq("GET", "/billing/invoices", { token });
  check("List invoices 200", listInvRes.status === 200, `got ${listInvRes.status}`);
  check("Invoice appears in list", listInvRes.data.invoices?.some((i) => i._id === invoiceId), `got ${listInvRes.data.invoices?.length} invoices`);

  // TEST 7: Refund processing regression
  console.log("\n=== Refund Processing Regression ===");
  const refundRes = await apiReq("POST", "/billing/refunds", {
    body: { paymentId: payRes.data.payment._id, orderId, amount: orderTotal, reason: "Full refund test" },
    token,
  });
  check("Create full refund 201", refundRes.status === 201, `got ${refundRes.status}`);
  const refundId = refundRes.data.refund?._id;

  const procRefRes = await apiReq("PATCH", `/billing/refunds/${refundId}/process`, {
    body: { status: "SUCCEEDED", refundMethod: "MANUAL" },
    token,
  });
  check("Process refund 200", procRefRes.status === 200, `got ${procRefRes.status}`);

  const summaryRes = await apiReq("GET", `/billing/orders/${orderId}/summary`, { token });
  check("Order REFUNDED after full refund", summaryRes.data.summary?.paymentStatus === "REFUNDED", `got ${summaryRes.data.summary?.paymentStatus}`);
  check("Order totalRefunded equals order total", summaryRes.data.summary?.totalRefunded === orderTotal, `got ${summaryRes.data.summary?.totalRefunded}`);

  // TEST 8: Refund cannot exceed remaining
  const excessRefRes = await apiReq("POST", "/billing/refunds", {
    body: { paymentId: payRes.data.payment._id, orderId, amount: 1, reason: "Excess refund test" },
    token,
  });
  check("Excess refund rejected 400", excessRefRes.status === 400, `got ${excessRefRes.status}`);

  console.log(`\nResults: ${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => { console.error(err); process.exit(1); });
