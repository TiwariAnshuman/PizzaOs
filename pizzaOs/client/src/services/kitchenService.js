import api from "./api";

// List kitchen orders with optional filters/pagination.
// Response: { success, message, orders, pagination, summary }
const getKitchenOrders = async (params = {}) => {
  const response = await api.get("/kitchen/orders", { params });
  return response.data;
};

// Get a single kitchen order by ID (full snapshots + status history).
// Response: { success, message, order }
const getKitchenOrderById = async (id) => {
  const response = await api.get(`/kitchen/orders/${id}`);
  return response.data.order;
};

// Update a kitchen order status.
// Body: { status, note?, cancellationReason? }
// Response: { success, message, order }
const updateKitchenOrderStatus = async (id, payload) => {
  const response = await api.patch(`/kitchen/orders/${id}/status`, payload);
  return response.data.order;
};

const kitchenService = {
  getKitchenOrders,
  getKitchenOrderById,
  updateKitchenOrderStatus,
};

export default kitchenService;