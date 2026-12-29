import api from "../../services/api";

const getMenu = async (params = {}) => {
  const response = await api.get("/public/menu", { params });
  return response.data;
};

const getMenuItem = async (id, params = {}) => {
  const response = await api.get(`/public/menu/${id}`, { params });
  return response.data;
};

export default { getMenu, getMenuItem };