// Pure formatting + order-domain helpers for the Orders frontend.
// Amounts are stored and returned by the backend in integer paise, so all money
// formatting converts paise -> rupees before rendering. The backend remains the
// source of truth for transitions; the lifecycle map below is used ONLY to decide
// which next statuses to display.

export const ORDER_STATUS_LABELS = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  PREPARING: "Preparing",
  READY: "Ready",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

export const ORDER_TYPE_LABELS = {
  DINE_IN: "Dine In",
  TAKEAWAY: "Takeaway",
  DELIVERY: "Delivery",
};

export const ORDER_STATUS_STYLES = {
  PENDING: { classes: "bg-amber-50 text-amber-700 ring-amber-600/20", dot: "bg-amber-500" },
  CONFIRMED: { classes: "bg-blue-50 text-blue-700 ring-blue-600/20", dot: "bg-blue-500" },
  PREPARING: { classes: "bg-indigo-50 text-indigo-700 ring-indigo-600/20", dot: "bg-indigo-500" },
  READY: { classes: "bg-emerald-50 text-emerald-700 ring-emerald-600/20", dot: "bg-emerald-500" },
  COMPLETED: { classes: "bg-teal-50 text-teal-700 ring-teal-600/20", dot: "bg-teal-500" },
  CANCELLED: { classes: "bg-rose-50 text-rose-700 ring-rose-600/20", dot: "bg-rose-500" },
  UNKNOWN: { classes: "bg-gray-100 text-gray-700 ring-gray-500/20", dot: "bg-gray-400" },
};

export const ORDER_TYPE_STYLES = {
  DINE_IN: "bg-slate-100 text-slate-700 ring-slate-500/20",
  TAKEAWAY: "bg-violet-50 text-violet-700 ring-violet-600/20",
  DELIVERY: "bg-sky-50 text-sky-700 ring-sky-600/20",
  UNKNOWN: "bg-gray-100 text-gray-700 ring-gray-500/20",
};

// Mirrors the backend lifecycle. Used only to filter the dropdown of next statuses;
// the server re-validates every transition and is authoritative.
export const ORDER_STATUS_TRANSITIONS = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PREPARING", "CANCELLED"],
  PREPARING: ["READY"],
  READY: ["COMPLETED"],
  COMPLETED: [],
  CANCELLED: [],
};

export const validNextStatuses = (status) => ORDER_STATUS_TRANSITIONS[status] || [];

// Transitions that warrant an explicit confirmation before submitting.
export const CONFIRM_TRANSITIONS = ["CANCELLED", "COMPLETED"];

// Roles permitted to change order status. Mirrors the backend ORDERS_UPDATE matrix
// (admin/manager/cashier). The backend remains authoritative and will reject
// unauthorized callers regardless of this UI hint.
export const STATUS_UPDATE_ROLES = ["admin", "manager", "cashier"];
export const canUpdateStatusRole = (role) => STATUS_UPDATE_ROLES.includes(role);

export const ORDER_CREATE_ROLES = ["admin", "manager", "cashier"];
export const canCreateOrderRole = (role) => ORDER_CREATE_ROLES.includes(role);

export const formatInr = (paise) => {
  if (paise === null || paise === undefined || Number.isNaN(Number(paise))) return "—";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(paise) / 100);
};

const toDate = (value) => {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};

export const formatDateTime = (value) => {
  const d = toDate(value);
  if (!d) return "—";
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

export const formatDate = (value) => {
  const d = toDate(value);
  if (!d) return "—";
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

export const formatTime = (value) => {
  const d = toDate(value);
  if (!d) return "—";
  return d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });
};

// Mask a phone number, keeping only the last four digits visible.
export const maskPhone = (phone) => {
  if (!phone) return "—";
  const digits = String(phone);
  if (digits.length <= 4) return digits;
  return "•".repeat(digits.length - 4) + digits.slice(-4);
};

export const formatElapsed = (value, now = new Date()) => {
  const d = toDate(value);
  if (!d) return "—";
  const diffMs = Math.max(0, now.getTime() - d.getTime());
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;
  if (hours < 24) return remaining ? `${hours}h ${remaining}m ago` : `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
};
export const summarizeItems = (orderItems) => {
  const items = Array.isArray(orderItems) ? orderItems : [];
  const lineCount = items.length;
  const totalQty = items.reduce((sum, it) => sum + (Number(it?.quantity) || 0), 0);
  const label = lineCount === 0
    ? "No items"
    : `${lineCount} ${lineCount === 1 ? "item" : "items"} · ${totalQty} qty`;
  return { lineCount, totalQty, label };
};

export const REFUND_TYPE_LABELS = {
  FULL: "Full Refund",
  PARTIAL: "Partial Refund",
};

export const REFUND_STATUS_LABELS = {
  PENDING: "Pending",
  PROCESSING: "Processing",
  SUCCEEDED: "Succeeded",
  FAILED: "Failed",
  CANCELLED: "Cancelled",
};

export const REFUND_STATUS_STYLES = {
  PENDING: { classes: "bg-amber-50 text-amber-700 ring-amber-600/20", dot: "bg-amber-500" },
  PROCESSING: { classes: "bg-blue-50 text-blue-700 ring-blue-600/20", dot: "bg-blue-500" },
  SUCCEEDED: { classes: "bg-teal-50 text-teal-700 ring-teal-600/20", dot: "bg-teal-500" },
  FAILED: { classes: "bg-rose-50 text-rose-700 ring-rose-600/20", dot: "bg-rose-500" },
  CANCELLED: { classes: "bg-gray-100 text-gray-700 ring-gray-500/20", dot: "bg-gray-400" },
};
