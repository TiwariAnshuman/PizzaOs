import api from "./api";

// Get all menu items with optional filters and pagination
const getMenuItems = async (params = {}) => {
  const response = await api.get("/menu/items", { params });
  return response.data;
};

// Get a single menu item by ID
const getMenuItemById = async (id) => {
  const response = await api.get(`/menu/items/${id}`);
  return response.data;
};

// Create a new menu item
const createMenuItem = async (itemData) => {
  const response = await api.post("/menu/items", itemData);
  return response.data;
};

// Update menu item details
const updateMenuItem = async (id, itemData) => {
  const response = await api.patch(`/menu/items/${id}`, itemData);
  return response.data;
};

// Change availability status
const updateMenuItemAvailability = async (id, isAvailable) => {
  const response = await api.patch(`/menu/items/${id}/availability`, {
    isAvailable,
  });
  return response.data;
};

// Change active status
const updateMenuItemStatus = async (id, isActive) => {
  const response = await api.patch(`/menu/items/${id}/status`, {
    isActive,
  });
  return response.data;
};

const menuItemService = {
  getMenuItems,
  getMenuItemById,
  createMenuItem,
  updateMenuItem,
  updateMenuItemAvailability,
  updateMenuItemStatus,
};

export default menuItemService;
