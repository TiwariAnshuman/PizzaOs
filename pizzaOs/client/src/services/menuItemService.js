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

// Customization groups

// List all customization groups for a menu item
const getCustomizationGroups = async (itemId) => {
  const response = await api.get(`/menu/items/${itemId}/customizations`);
  return response.data;
};

// Get a single customization group
const getCustomizationGroup = async (itemId, groupId) => {
  const response = await api.get(
    `/menu/items/${itemId}/customizations/${groupId}`
  );
  return response.data;
};

// Create a customization group
const createCustomizationGroup = async (itemId, groupData) => {
  const response = await api.post(
    `/menu/items/${itemId}/customizations`,
    groupData
  );
  return response.data;
};

// Update a customization group
const updateCustomizationGroup = async (itemId, groupId, groupData) => {
  const response = await api.patch(
    `/menu/items/${itemId}/customizations/${groupId}`,
    groupData
  );
  return response.data;
};

// Delete a customization group
const deleteCustomizationGroup = async (itemId, groupId) => {
  const response = await api.delete(
    `/menu/items/${itemId}/customizations/${groupId}`
  );
  return response.data;
};

// Update customization group status (isActive)
const updateCustomizationGroupStatus = async (itemId, groupId, isActive) => {
  const response = await api.patch(
    `/menu/items/${itemId}/customizations/${groupId}/status`,
    { isActive }
  );
  return response.data;
};

// Update customization option status (isAvailable)
const updateCustomizationOptionStatus = async (
  itemId,
  groupId,
  optionId,
  isAvailable
) => {
  const response = await api.patch(
    `/menu/items/${itemId}/customizations/${groupId}/options/${optionId}/status`,
    { isAvailable }
  );
  return response.data;
};

const menuItemService = {
  getMenuItems,
  getMenuItemById,
  createMenuItem,
  updateMenuItem,
  updateMenuItemAvailability,
  updateMenuItemStatus,
  getCustomizationGroups,
  getCustomizationGroup,
  createCustomizationGroup,
  updateCustomizationGroup,
  deleteCustomizationGroup,
  updateCustomizationGroupStatus,
  updateCustomizationOptionStatus,
};

export default menuItemService;
