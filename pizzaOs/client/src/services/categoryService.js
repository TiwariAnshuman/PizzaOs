import api from "./api";

// Get all categories with optional filters and pagination
const getCategories = async (params = {}) => {
  const response = await api.get("/menu/categories", { params });
  return response.data;
};

// Get a single category by ID
const getCategoryById = async (id) => {
  const response = await api.get(`/menu/categories/${id}`);
  return response.data;
};

// Create a new category
const createCategory = async (categoryData) => {
  const response = await api.post("/menu/categories", categoryData);
  return response.data;
};

// Update category details
const updateCategory = async (id, categoryData) => {
  const response = await api.patch(`/menu/categories/${id}`, categoryData);
  return response.data;
};

// Activate or deactivate a category
const updateCategoryStatus = async (id, isActive) => {
  const response = await api.patch(`/menu/categories/${id}/status`, {
    isActive,
  });
  return response.data;
};

// Delete a category
const deleteCategory = async (id) => {
  const response = await api.delete(`/menu/categories/${id}`);
  return response.data;
};

const categoryService = {
  getCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  updateCategoryStatus,
  deleteCategory,
};

export default categoryService;
