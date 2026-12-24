
import api from "./api";

// Get all staff members with optional filters and pagination
const getStaff = async (params = {}) => {
  const response = await api.get("/staff", { params });
  return response.data;
};

// Get a single staff member by ID
const getStaffMember = async (id) => {
  const response = await api.get(`/staff/${id}`);
  return response.data;
};

// Create a new staff member
const createStaff = async (staffData) => {
  const response = await api.post("/staff", staffData);
  return response.data;
};

// Update staff member details
const updateStaff = async (id, staffData) => {
  const response = await api.patch(`/staff/${id}`, staffData);
  return response.data;
};

// Activate or deactivate a staff member
const updateStaffStatus = async (id, isActive) => {
  const response = await api.patch(`/staff/${id}/status`, {
    isActive,
  });

  return response.data;
};

const staffService = {
  getStaff,
  getStaffMember,
  createStaff,
  updateStaff,
  updateStaffStatus,
};

export default staffService;
