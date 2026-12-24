
import { useCallback, useEffect, useState } from "react";
import {
  Search,
  Users,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  UserPlus,
  AlertCircle,
  X,
  Plus,
  CheckCircle,
  Pencil,
} from "lucide-react";

import staffService from "../../services/staffService";

const initialForm = {
  name: "",
  email: "",
  password: "",
  role: "cashier",
  phone: "",
};

const Staff = () => {
  // Staff list state
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Search and filters
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");

  // Pagination
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    totalPages: 1,
    total: 0,
  });

  const limit = 10;

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState("create");
  const [editingStaffId, setEditingStaffId] = useState(null);

  const [formData, setFormData] = useState(initialForm);
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Fetch staff members
  const fetchStaff = useCallback(
    async (overrides = {}) => {
      try {
        setLoading(true);
        setError("");

        const params = {
          page,
          limit,
          ...(search.trim() && { search: search.trim() }),
          ...(role && { role }),
          ...(status && { status }),
          ...overrides,
        };

        const response = await staffService.getStaff(params);
        const staffList = response.staff || [];

        setStaff(staffList);

        setPagination({
          totalPages:
            response.pagination?.totalPages ??
            response.totalPages ??
            1,
          total:
            response.pagination?.total ??
            response.total ??
            staffList.length,
        });
      } catch (err) {
        setError(
          err.response?.data?.message ||
            "Unable to load staff members. Please try again."
        );
        setStaff([]);
      } finally {
        setLoading(false);
      }
    },
    [page, search, role, status]
  );

  useEffect(() => {
    fetchStaff();
  }, [fetchStaff]);

  // Search and filter handlers
  const handleSearch = (value) => {
    setSearch(value);
    setPage(1);
  };

  const handleRoleChange = (value) => {
    setRole(value);
    setPage(1);
  };

  const handleStatusChange = (value) => {
    setStatus(value);
    setPage(1);
  };

  const clearFilters = () => {
    setSearch("");
    setRole("");
    setStatus("");
    setPage(1);
  };

  // Form handlers
  const handleFormChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setFormError("");
  };

  // Open Add Staff modal
  const openCreateModal = () => {
    setModalMode("create");
    setEditingStaffId(null);
    setFormData(initialForm);
    setFormError("");
    setIsModalOpen(true);
  };

  // Open Edit Staff modal
  const openEditModal = (member) => {
    if (!member?._id || member.role === "admin") return;

    setModalMode("edit");
    setEditingStaffId(member._id);

    setFormData({
      name: member.name || "",
      email: member.email || "",
      password: "",
      role: member.role || "cashier",
      phone: member.phone || "",
    });

    setFormError("");
    setIsModalOpen(true);
  };

  // Close modal
  const closeModal = () => {
    if (submitting) return;

    setIsModalOpen(false);
    setModalMode("create");
    setEditingStaffId(null);
    setFormData(initialForm);
    setFormError("");
  };

  // Validate shared form fields
  const validateForm = () => {
    const name = formData.name.trim();
    const email = formData.email.trim().toLowerCase();

    if (name.length < 2 || name.length > 60) {
      return "Name must contain between 2 and 60 characters.";
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return "Please enter a valid email address.";
    }

    if (!["manager", "cashier", "kitchen"].includes(formData.role)) {
      return "Please select a valid staff role.";
    }

    return "";
  };

  // Create staff member
  const handleCreateStaff = async () => {
    const validationError = validateForm();

    if (validationError) {
      setFormError(validationError);
      return;
    }

    const name = formData.name.trim();
    const email = formData.email.trim().toLowerCase();
    const password = formData.password;
    const phone = formData.phone.trim();

    if (password.length < 8) {
      setFormError("Password must contain at least 8 characters.");
      return;
    }

    try {
      setSubmitting(true);
      setFormError("");
      setSuccess("");

      await staffService.createStaff({
        name,
        email,
        password,
        role: formData.role,
        phone,
      });

      setIsModalOpen(false);
      setFormData(initialForm);
      setModalMode("create");
      setEditingStaffId(null);

      setSearch("");
      setRole("");
      setStatus("");
      setPage(1);

      setSuccess(`${name} has been added successfully.`);

      await fetchStaff({
        page: 1,
        search: "",
        role: "",
        status: "",
      });
    } catch (err) {
      setFormError(
        err.response?.data?.message ||
          "Unable to create staff member. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Update staff member
  const handleUpdateStaff = async () => {
    if (!editingStaffId) {
      setFormError("Staff member ID is missing.");
      return;
    }

    const validationError = validateForm();

    if (validationError) {
      setFormError(validationError);
      return;
    }

    const name = formData.name.trim();
    const email = formData.email.trim().toLowerCase();
    const phone = formData.phone.trim();

    try {
      setSubmitting(true);
      setFormError("");
      setSuccess("");

      await staffService.updateStaff(editingStaffId, {
        name,
        email,
        phone,
        role: formData.role,
      });

      setIsModalOpen(false);
      setFormData(initialForm);
      setModalMode("create");
      setEditingStaffId(null);

      setSuccess(`${name}'s details have been updated successfully.`);

      await fetchStaff();
    } catch (err) {
      setFormError(
        err.response?.data?.message ||
          "Unable to update staff member. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Form submit handler
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (modalMode === "edit") {
      await handleUpdateStaff();
    } else {
      await handleCreateStaff();
    }
  };

  // Role badge styles
  const getRoleStyle = (staffRole) => {
    const styles = {
      admin: "bg-purple-100 text-purple-700",
      manager: "bg-blue-100 text-blue-700",
      cashier: "bg-amber-100 text-amber-700",
      kitchen: "bg-orange-100 text-orange-700",
    };

    return styles[staffRole] || "bg-gray-100 text-gray-700";
  };

  return (
    <div className="space-y-6">

      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Staff Management
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Manage your restaurant team and employee accounts.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="flex items-center justify-center gap-2 rounded-lg bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600"
        >
          <UserPlus size={18} />
          Add Staff
        </button>
      </div>

      {/* Success Message */}
      {success && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          <div className="flex items-center gap-2">
            <CheckCircle size={18} />
            {success}
          </div>

          <button
            type="button"
            onClick={() => setSuccess("")}
            aria-label="Dismiss success message"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* Summary Card */}
      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
            <Users size={24} />
          </div>

          <div>
            <p className="text-sm text-gray-500">
              Total Staff Members
            </p>

            <h2 className="text-2xl font-bold text-gray-900">
              {loading ? "..." : pagination.total}
            </h2>
          </div>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">

          {/* Search */}
          <div className="relative">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              type="text"
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder="Search by name or email..."
              className="w-full rounded-lg border border-gray-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
            />
          </div>

          {/* Role Filter */}
          <select
            value={role}
            onChange={(e) => handleRoleChange(e.target.value)}
            className="rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-orange-500"
          >
            <option value="">All Roles</option>
            <option value="manager">Manager</option>
            <option value="cashier">Cashier</option>
            <option value="kitchen">Kitchen</option>
          </select>

          {/* Status Filter */}
          <select
            value={status}
            onChange={(e) => handleStatusChange(e.target.value)}
            className="rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-orange-500"
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        <div className="mt-3 flex justify-end">
          <button
            type="button"
            onClick={clearFilters}
            className="text-sm font-medium text-orange-600 hover:text-orange-700"
          >
            Clear filters
          </button>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <div className="flex items-center gap-2">
            <AlertCircle size={18} />
            {error}
          </div>

          <button
            type="button"
            onClick={() => fetchStaff()}
            className="font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* Staff Table */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">

        {/* Table Header */}
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
          <div>
            <h2 className="font-semibold text-gray-900">
              Team Members
            </h2>

            <p className="mt-1 text-xs text-gray-500">
              Employee accounts registered in your restaurant.
            </p>
          </div>

          <button
            type="button"
            onClick={() => fetchStaff()}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw
              size={15}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left">

            <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-5 py-4 font-semibold">Employee</th>
                <th className="px-5 py-4 font-semibold">Role</th>
                <th className="px-5 py-4 font-semibold">Phone</th>
                <th className="px-5 py-4 font-semibold">Status</th>
                <th className="px-5 py-4 font-semibold">Joined</th>
                <th className="px-5 py-4 text-right font-semibold">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td
                    colSpan="6"
                    className="px-5 py-12 text-center text-sm text-gray-500"
                  >
                    Loading staff members...
                  </td>
                </tr>
              ) : staff.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-5 py-12 text-center">
                    <Users
                      className="mx-auto mb-3 text-gray-300"
                      size={32}
                    />

                    <p className="font-medium text-gray-700">
                      No staff members found
                    </p>

                    <p className="mt-1 text-sm text-gray-500">
                      Try changing your search or filters.
                    </p>
                  </td>
                </tr>
              ) : (
                staff.map((member) => (
                  <tr
                    key={member._id}
                    className="transition hover:bg-gray-50"
                  >
                    {/* Employee */}
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-orange-100 font-semibold text-orange-700">
                          {member.name?.charAt(0)?.toUpperCase() || "?"}
                        </div>

                        <div>
                          <p className="font-medium text-gray-900">
                            {member.name}
                          </p>

                          <p className="text-sm text-gray-500">
                            {member.email}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Role */}
                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${getRoleStyle(member.role)}`}
                      >
                        {member.role}
                      </span>
                    </td>

                    {/* Phone */}
                    <td className="px-5 py-4 text-sm text-gray-600">
                      {member.phone || "—"}
                    </td>

                    {/* Status */}
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                          member.isActive
                            ? "bg-green-100 text-green-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            member.isActive
                              ? "bg-green-600"
                              : "bg-red-600"
                          }`}
                        />

                        {member.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>

                    {/* Joined */}
                    <td className="px-5 py-4 text-sm text-gray-500">
                      {member.createdAt
                        ? new Date(member.createdAt).toLocaleDateString("en-IN")
                        : "—"}
                    </td>

                    {/* Actions */}
                    <td className="px-5 py-4 text-right">
                      {member.role !== "admin" && (
                        <button
                          type="button"
                          onClick={() => openEditModal(member)}
                          className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-600 transition hover:border-orange-200 hover:bg-orange-50 hover:text-orange-600"
                          aria-label={`Edit ${member.name}`}
                        >
                          <Pencil size={15} />
                          Edit
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-col gap-3 border-t border-gray-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-gray-500">
            Page {page} of {pagination.totalPages}
            {" · "}
            {pagination.total} staff members
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((current) => current - 1)}
              className="flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={16} />
              Previous
            </button>

            <button
              type="button"
              disabled={page >= pagination.totalPages || loading}
              onClick={() => setPage((current) => current + 1)}
              className="flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Add / Edit Staff Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              closeModal();
            }
          }}
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-2xl">

            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-gray-100 px-6 py-5">
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  {modalMode === "edit"
                    ? "Edit Staff Member"
                    : "Add Staff Member"}
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  {modalMode === "edit"
                    ? "Update this employee's information."
                    : "Create a new employee account."}
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={submitting}
                className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50"
                aria-label="Close modal"
              >
                <X size={21} />
              </button>
            </div>

            {/* Modal Form */}
            <form
              onSubmit={handleSubmit}
              className="space-y-5 p-6"
            >

              {/* Name */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Full Name *
                </label>

                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleFormChange}
                  placeholder="Enter employee name"
                  required
                  minLength={2}
                  maxLength={60}
                  autoFocus
                  className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                />
              </div>

              {/* Email */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Email Address *
                </label>

                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleFormChange}
                  placeholder="employee@example.com"
                  required
                  className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                />
              </div>

              {/* Password - Create mode only */}
              {modalMode === "create" && (
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Temporary Password *
                  </label>

                  <input
                    type="password"
                    name="password"
                    value={formData.password}
                    onChange={handleFormChange}
                    placeholder="Minimum 8 characters"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                  />

                  <p className="mt-1.5 text-xs text-gray-400">
                    The employee can use this password to log in.
                  </p>
                </div>
              )}

              {/* Phone */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Phone Number
                </label>

                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleFormChange}
                  placeholder="Enter phone number"
                  className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                />
              </div>

              {/* Role */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Staff Role *
                </label>

                <select
                  name="role"
                  value={formData.role}
                  onChange={handleFormChange}
                  required
                  className="w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                >
                  <option value="manager">Manager</option>
                  <option value="cashier">Cashier</option>
                  <option value="kitchen">Kitchen</option>
                </select>

                <p className="mt-1.5 text-xs text-gray-400">
                  Permissions depend on the selected role.
                </p>
              </div>

              {/* Form Error */}
              {formError && (
                <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  <AlertCircle
                    size={18}
                    className="mt-0.5 shrink-0"
                  />

                  <p>{formError}</p>
                </div>
              )}

              {/* Form Actions */}
              <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={submitting}
                  className="rounded-lg border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex items-center justify-center gap-2 rounded-lg bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <RefreshCw
                        size={16}
                        className="animate-spin"
                      />
                      {modalMode === "edit" ? "Saving..." : "Creating..."}
                    </>
                  ) : (
                    <>
                      {modalMode === "edit" ? (
                        <Pencil size={16} />
                      ) : (
                        <Plus size={17} />
                      )}

                      {modalMode === "edit"
                        ? "Save Changes"
                        : "Create Staff"}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Staff;
