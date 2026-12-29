import { io } from "socket.io-client";
import mongoose from "mongoose";

const BASE = "http://localhost:5000/api";
const SOCKET_URL = "http://localhost:5000";

const results = [];
const assert = (name, condition, detail = "") => {
  results.push({ name, pass: condition, detail });
  console.log(
    `${condition ? "PASS" : "FAIL"}: ${name}${condition ? "" : " - " + detail}`
  );
};

const delay = (ms) => new Promise((r) => setTimeout(r, ms));

let adminToken = null;
let orderId = null;
let orderNumber = null;
let trackingToken = null;

try {
  // 1. Login as admin
  const login = await fetch(`${BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      restaurantSlug: "pizzaos-varanasi",
      email: "admin@pizzaos.com",
      password: "1234567890123",
    }),
  });
  const loginData = await login.json();
  assert("admin login", login.ok && loginData.success, loginData.message || "");
  adminToken = loginData.accessToken;

  // 2. Get a menu item id (known stable test data)
  const itemId = "6b3332634a3230ede2b28169";
  const groupId = "6b3332634a3230ede2b2816a";
  const optionId = "6b3332634a3230ede2b2816b";

  // 3. Place a customer order (TAKEAWAY)
  const createRes = await fetch(`${BASE}/public/orders`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      customer: { name: "Track Customer", phone: "9876543210" },
      fulfillmentType: "TAKEAWAY",
      items: [{ menuItemId: itemId, quantity: 1, selectedCustomizations: [{ groupId, optionIds: [optionId] }] }],
    }),
  });
  const createData = await createRes.json();
  assert(
    "customer order created",
    createRes.status === 201 && createData.success,
    createData.message || ""
  );
  orderId = createData.order._id;
  orderNumber = createData.order.orderNumber;
  trackingToken = createData.trackingToken;
  assert("tracking token issued", !!trackingToken, "");
  assert(
    "order status PENDING",
    createData.order.orderStatus === "PENDING",
    createData.order.orderStatus
  );
  assert("createdBy null", createData.order.createdBy == null, String(createData.order.createdBy));

  // 4. Socket: connect with valid tracking token -> tracking:connected
  const socket = io(SOCKET_URL, {
    auth: { token: trackingToken },
    transports: ["websocket", "polling"],
  });
  socket.onAny((event, args) => {
    console.log("SOCKET EVENT:", event, JSON.stringify(args)?.slice(0, 200));
  });
  let connectedEvent = null;
  socket.on("tracking:connected", (data) => {
    connectedEvent = data;
  });
  await delay(3000);
  assert(
    "socket connected with valid token",
    socket.connected && !!connectedEvent,
    socket.connected ? "" : "not connected"
  );
  assert(
    "connected event status PENDING",
    connectedEvent && connectedEvent.status === "PENDING",
    JSON.stringify(connectedEvent)
  );
  assert("connected event orderNumber", connectedEvent && connectedEvent.orderNumber === orderNumber, "");

  // 5. Socket: invalid token rejected
  const badSocket = io(SOCKET_URL, { auth: { token: "invalid.token.here" }, transports: ["websocket", "polling"] });
  let authError = null;
  badSocket.on("connect_error", (err) => { authError = err.message; });
  await delay(1500);
  assert("invalid token rejected", !!authError, "");
  badSocket.disconnect();

  // 6. Admin updates status to CONFIRMED -> socket receives order:statusUpdated
  let statusEvent = null;
  socket.on("order:statusUpdated", (payload) => {
    statusEvent = payload;
  });
  const updRes = await fetch(`${BASE}/orders/${orderId}/status`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ status: "CONFIRMED" }),
  });
  const updData = await updRes.json();
  assert("admin status update OK", updRes.status === 200 && updData.success, updData.message || "");
  await delay(1000);
  assert(
    "socket received statusUpdated",
    !!statusEvent && statusEvent.orderNumber === orderNumber,
    JSON.stringify(statusEvent)
  );
  assert(
    "socket status CONFIRMED",
    statusEvent && statusEvent.currentStatus === "CONFIRMED",
    JSON.stringify(statusEvent)
  );

  // 7. Admin cancels the order -> customer receives CANCELLED
  statusEvent = null;
  const cancelRes = await fetch(`${BASE}/orders/${orderId}/status`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ status: "CANCELLED", cancellationReason: "Customer requested cancellation" }),
  });
  const cancelData = await cancelRes.json();
  assert("admin cancel OK", cancelRes.status === 200 && cancelData.success, cancelData.message || "");
  await delay(1000);
  assert(
    "socket received cancel event",
    !!statusEvent && statusEvent.orderNumber === orderNumber,
    JSON.stringify(statusEvent)
  );
  assert(
    "socket status CANCELLED",
    statusEvent && statusEvent.currentStatus === "CANCELLED",
    JSON.stringify(statusEvent)
  );

  // 7. Tracking-token endpoint: wrong phone -> 403 (valid format, wrong number)
  const wrongPhone = await fetch(`${BASE}/public/orders/${encodeURIComponent(orderNumber)}/tracking-token?phone=9999999999`);
  assert("wrong phone rejected", wrongPhone.status === 403, String(wrongPhone.status));

  // 8. Tracking-token endpoint: correct phone -> 200
  const rightPhone = await fetch(`${BASE}/public/orders/${encodeURIComponent(orderNumber)}/tracking-token?phone=9876543210`);
  const rightPhoneData = await rightPhone.json();
  assert("correct phone issued token", rightPhone.status === 200 && rightPhoneData.success, rightPhoneData.message || "");

  // 9. Tracking-token endpoint: correct phone with +91 prefix -> 200 (normalization)
  const phonePlus91 = await fetch(`${BASE}/public/orders/${encodeURIComponent(orderNumber)}/tracking-token?phone=%2B919876543210`);
  const phonePlus91Data = await phonePlus91.json();
  assert("phone with +91 issued token", phonePlus91.status === 200 && phonePlus91Data.success, phonePlus91Data.message || "");

  // 10. Tracking-token endpoint: correct phone with spaces -> 200 (normalization)
  const phoneSpaces = await fetch(`${BASE}/public/orders/${encodeURIComponent(orderNumber)}/tracking-token?phone=98765%2043210`);
  const phoneSpacesData = await phoneSpaces.json();
  assert("phone with spaces issued token", phoneSpaces.status === 200 && phoneSpacesData.success, phoneSpacesData.message || "");

  // 11. Tracking-token endpoint: correct phone with 91 prefix -> 200 (normalization)
  const phone91Prefix = await fetch(`${BASE}/public/orders/${encodeURIComponent(orderNumber)}/tracking-token?phone=919876543210`);
  assert("phone with 91 prefix issued token", phone91Prefix.status === 200, String(phone91Prefix.status));

  // 12. Tracking-token endpoint: invalid phone format -> 400
  const invalidPhone = await fetch(`${BASE}/public/orders/${encodeURIComponent(orderNumber)}/tracking-token?phone=12345`);
  assert("invalid phone format 400", invalidPhone.status === 400, String(invalidPhone.status));

  // 13. Tracking-summary: bearer token -> 200 order summary
  const summary = await fetch(`${BASE}/public/orders/tracking-summary`, {
    headers: { Authorization: `Bearer ${trackingToken}` },
  });
  const summaryData = await summary.json();
  assert("tracking summary OK", summary.status === 200 && summaryData.success, summaryData.message || "");
  assert("summary orderNumber", summaryData.order && summaryData.order.orderNumber === orderNumber, "");

  // 10. Tracking-summary: no token -> 401
  const noToken = await fetch(`${BASE}/public/orders/tracking-summary`);
  assert("tracking summary no token 401", noToken.status === 401, String(noToken.status));

  socket.disconnect();
} catch (error) {
  console.error("TEST ERROR:", error.message);
  results.push({ name: "unhandled error", pass: false, detail: error.message });
}

const pass = results.filter((r) => r.pass).length;
const fail = results.filter((r) => !r.pass).length;
console.log(`\nResults: ${pass} passed, ${fail} failed`);

try {
  await mongoose.connect("mongodb://127.0.0.1:27017/pizzaos");
  if (orderId) {
    await mongoose.model("Order").deleteOne({ _id: orderId });
  }
  await mongoose.disconnect();
} catch (error) {
  console.log("Cleanup note:", error.message);
}

process.exit(fail === 0 ? 0 : 1);
