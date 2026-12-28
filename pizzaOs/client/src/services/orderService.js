import api from "./api";

// List orders with optional search/filters/pagination and an optional summary.
// Response: { success, message, orders, pagination, summary }
const getOrders = async (params = {}) => {
  const response = await api.get("/orders", { params });
  return response.data;
};

// Get a single order by ID (full snapshots + status history).
// Response: { success, message, order }
const getOrderById = async (id) => {
  const response = await api.get(`/orders/${id}`);
  return response.data.order;
};

// Update an order status (backend validates the lifecycle transition).
// Body: { status, note?, cancellationReason? }
// Response: { success, message, order } where order is the updated order.
const updateOrderStatus = async (id, payload) => {
  const response = await api.patch(`/orders/${id}/status`, payload);
  return response.data.order;
};

// Count orders matching a status within the given (non-status) filters.
// Used for the "Ready" summary card, which the backend summary does not include.
// Returns the total matching count (not the current page length).
const getOrderCountByStatus = async (status, params = {}) => {
  const response = await api.get("/orders", { params: { ...params, status, limit: 1 } });
  return response.data.pagination?.total ?? 0;
};

// Create a new order. Body: orderType, customer, items, optional deliveryAddress/discountAmount.
// Response: { success, message, order }
const createOrder = async (payload) => {
  const response = await api.post("/orders", payload);
  return response.data.order;
};

const orderService = {
  getOrders,
  getOrderById,
  updateOrderStatus,
  getOrderCountByStatus,
  createOrder,
};

export default orderService;
