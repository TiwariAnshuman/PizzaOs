import api from "../../services/api";

const createOrder = async (payload) => {
  const response = await api.post("/public/orders", payload);
  return response.data;
};

export default { createOrder };
