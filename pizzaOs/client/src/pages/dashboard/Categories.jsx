import { useCallback, useEffect, useState } from "react";
import {
  Search,
  SearchX,
  FilterX,
  FolderOpen,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Plus,
  AlertCircle,
  X,
  Pencil,
  Power,
} from "lucide-react";

import categoryService from "../../services/categoryService";
import Toast from "../../components/common/Toast";

const initialForm = {
  name: "",
  description: "",
  displayOrder: 0,
};

const Categories = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [listError, setListError] = useState("");

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [sortBy, setSortBy] = useState("displayOrder");
  const [sortOrder, setSortOrder] = useState("asc");

  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    totalPages: 1,
    total: 0,
  });

  const limit = 10;

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState("create");
  const [editingCategoryId, setEditingCategoryId] = useState(null);

  const [formData, setFormData] = useState(initialForm);
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [selectedCategory, setSelectedCategory] = useState(null);
  const [statusLoading, setStatusLoading] = useState(false);

  const fetchCategories = useCallback(
    async (overrides = {}) => {
      try {
        setLoading(true);
        setListError("");

        const params = {
          page,
          limit,
          ...(search.trim() && { search: search.trim() }),
          ...(status && { status }),
          sortBy,
          sortOrder,
          ...overrides,
        };

        const response = await categoryService.getCategories(params);
        const list = response.categories || [];

        setCategories(list);

        setPagination({
          totalPages:
            response.pagination?.totalPages ??
            response.totalPages ??
            1,
          total:
            response.pagination?.total ??
            response.total ??
            list.length,
        });
      } catch (err) {
        const message =
          err.response?.data?.message ||
          "Unable to load categories. Please try again.";

        setListError(message);
        setError(message);
        setCategories([]);
      } finally {
        setLoading(false);
      }
    },
    [page, search, status, sortBy, sortOrder]
  );

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const handleSearch = (value) => {
    setSearch(value);
    setPage(1);
  };

  const handleStatusChange = (value) => {
    setStatus(value);
    setPage(1);
  };

  const clearFilters = () => {
    setSearch("");
    setStatus("");
    setSortBy("displayOrder");
    setSortOrder("asc");
    setPage(1);
  };

  const handleClearSearch = () => {
    setSearch("");
    setPage(1);
  };

  const hasActiveSearch = Boolean(search.trim());
  const hasActiveFilters = Boolean(status);

  const hasNoCategoriesAtAll =
    pagination.total === 0 &&
    !hasActiveSearch &&
    !hasActiveFilters;

  const handleFormChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setFormError("");
  };

  const openCreateModal = () => {
    setModalMode("create");
    setEditingCategoryId(null);
    setFormData(initialForm);
    setFormError("");
    setIsModalOpen(true);
  };

  const openEditModal = (category) => {
    if (!category?._id) return;

    setModalMode("edit");
    setEditingCategoryId(category._id);

    setFormData({
      name: category.name || "",
      description: category.description || "",
      displayOrder: category.displayOrder ?? 0,
    });

    setFormError("");
    setIsModalOpen(true);
  };

  const closeModal = () => {
    if (submitting) return;

    setIsModalOpen(false);
    setModalMode("create");
    setEditingCategoryId(null);
    setFormData(initialForm);
    setFormError("");
  };

  const validateForm = () => {
    const name = formData.name.trim();

    if (name.length < 2 || name.length > 100) {
      return "Category name must contain between 2 and 100 characters.";
    }

    const order = Number(formData.displayOrder);

    if (Number.isNaN(order) || order < 0 || !Number.isInteger(order)) {
      return "Display order must be a non-negative integer.";
    }

    return "";
  };

  const handleCreateCategory = async () => {
    const validationError = validateForm();

    if (validationError) {
      setFormError(validationError);
      return;
    }

    try {
      setSubmitting(true);
      setFormError("");
      setSuccess("");
      setError("");

      await categoryService.createCategory({
        name: formData.name.trim(),
        description: formData.description.trim(),
        displayOrder: Number(formData.displayOrder),
      });

      setIsModalOpen(false);
      setFormData(initialForm);
      setModalMode("create");
      setEditingCategoryId(null);

      setSearch("");
      setStatus("");
      setSortBy("displayOrder");
      setSortOrder("asc");
      setPage(1);

      setSuccess("Category created successfully.");

      await fetchCategories({
        page: 1,
        search: "",
        status: "",
        sortBy: "displayOrder",
        sortOrder: "asc",
      });
    } catch (err) {
      setFormError(
        err.response?.data?.message ||
          "Unable to create category. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateCategory = async () => {
    if (!editingCategoryId) {
      setFormError("Category ID is missing.");
      return;
    }

    const validationError = validateForm();

    if (validationError) {
      setFormError(validationError);
      return;
    }

    try {
      setSubmitting(true);
      setFormError("");
      setSuccess("");
      setError("");

      await categoryService.updateCategory(editingCategoryId, {
        name: formData.name.trim(),
        description: formData.description.trim(),
        displayOrder: Number(formData.displayOrder),
      });

      setIsModalOpen(false);
      setFormData(initialForm);
      setModalMode("create");
      setEditingCategoryId(null);

      setSuccess("Category updated successfully.");

      await fetchCategories();
    } catch (err) {
      setFormError(
        err.response?.data?.message ||
          "Unable to update category. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (modalMode === "edit") {
      await handleUpdateCategory();
    } else {
      await handleCreateCategory();
    }
  };

  const openStatusConfirmation = (category) => {
    if (!category?._id) return;
    setSelectedCategory(category);
  };

  const closeStatusConfirmation = () => {
    if (statusLoading) return;
    setSelectedCategory(null);
  };

  const handleStatusToggle = async () => {
    if (!selectedCategory || statusLoading) return;

    const category = selectedCategory;
    const newStatus = !category.isActive;

    try {
      setStatusLoading(true);
      setError("");
      setSuccess("");

      await categoryService.updateCategoryStatus(category._id, newStatus);

      setSelectedCategory(null);

      setSuccess(
        `${category.name} has been ${
          newStatus ? "activated" : "deactivated"
        } successfully.`
      );

      await fetchCategories();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to update category status. Please try again."
      );
    } finally {
      setStatusLoading(false);
    }
  };

  const activeCount = categories.filter((c) => c.isActive).length;
  const inactiveCount = categories.filter((c) => !c.isActive).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Menu Categories
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Organize your restaurant menu into categories.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="flex items-center justify-center gap-2 rounded-lg bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600"
        >
          <Plus size={18} />
          Add Category
        </button>
      </div>

      {/* Toast notifications */}
      {success && (
        <Toast
          type="success"
          message={success}
          onClose={() => setSuccess("")}
          duration={4000}
        />
      )}

      {error && (
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <Toast
              type="error"
              message={error}
              onClose={() => setError("")}
              duration={6000}
            />
          </div>

          {listError && (
            <button
              type="button"
              onClick={() => fetchCategories()}
              disabled={loading}
              className="shrink-0 rounded-lg border border-gray-200 px-3 py-2 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
            >
              Retry
            </button>
          )}
        </div>
      )}

      {/* Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
              <FolderOpen size={24} />
            </div>
            <div>
              <p className="text-sm text-gray-500">Total Categories</p>
              <h2 className="text-2xl font-bold text-gray-900">
                {loading ? "..." : pagination.total}
              </h2>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-green-100 text-green-600">
              <FolderOpen size={24} />
            </div>
            <div>
              <p className="text-sm text-gray-500">Active</p>
              <h2 className="text-2xl font-bold text-gray-900">
                {loading ? "..." : activeCount}
              </h2>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-100 text-red-600">
              <FolderOpen size={24} />
            </div>
            <div>
              <p className="text-sm text-gray-500">Inactive</p>
              <h2 className="text-2xl font-bold text-gray-900">
                {loading ? "..." : inactiveCount}
              </h2>
            </div>
          </div>
        </div>
      </div>

      {/* Search and filters */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="relative">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder="Search by category name..."
              className="w-full rounded-lg border border-gray-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
            />
          </div>

          <select
            value={status}
            onChange={(e) => handleStatusChange(e.target.value)}
            className="rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-orange-500"
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>

          <select
            value={`${sortBy}-${sortOrder}`}
            onChange={(e) => {
              const [field, order] = e.target.value.split("-");
              setSortBy(field);
              setSortOrder(order);
              setPage(1);
            }}
            className="rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-orange-500"
          >
            <option value="displayOrder-asc">Display Order (Asc)</option>
            <option value="displayOrder-desc">Display Order (Desc)</option>
            <option value="name-asc">Name (A-Z)</option>
            <option value="name-desc">Name (Z-A)</option>
            <option value="createdAt-desc">Newest First</option>
            <option value="createdAt-asc">Oldest First</option>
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

      {/* Categories table */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
          <div>
            <h2 className="font-semibold text-gray-900">Categories</h2>
            <p className="mt-1 text-xs text-gray-500">
              Manage your menu categories.
            </p>
          </div>

          <button
            type="button"
            onClick={() => fetchCategories()}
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

        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left">
            <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-5 py-4 font-semibold">Name</th>
                <th className="px-5 py-4 font-semibold">Description</th>
                <th className="px-5 py-4 font-semibold">Order</th>
                <th className="px-5 py-4 font-semibold">Status</th>
                <th className="px-5 py-4 font-semibold">Created</th>
                <th className="px-5 py-4 text-right font-semibold">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {loading ? (
                Array.from({ length: 5 }).map((_, index) => (
                  <tr key={index} className="animate-pulse">
                    <td className="px-5 py-4">
                      <div className="h-3 w-32 rounded bg-gray-200" />
                    </td>
                    <td className="px-5 py-4">
                      <div className="h-3 w-44 rounded bg-gray-200" />
                    </td>
                    <td className="px-5 py-4">
                      <div className="h-3 w-12 rounded bg-gray-200" />
                    </td>
                    <td className="px-5 py-4">
                      <div className="h-6 w-16 rounded-full bg-gray-200" />
                    </td>
                    <td className="px-5 py-4">
                      <div className="h-3 w-20 rounded bg-gray-200" />
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <div className="h-8 w-16 rounded-lg bg-gray-200" />
                        <div className="h-8 w-24 rounded-lg bg-gray-200" />
                      </div>
                    </td>
                  </tr>
                ))
              ) : listError ? (
                <tr>
                  <td colSpan="6" className="px-5 py-12 text-center">
                    <AlertCircle
                      className="mx-auto mb-3 text-red-400"
                      size={32}
                    />
                    <p className="font-medium text-gray-700">
                      Unable to display categories
                    </p>
                    <p className="mt-1 text-sm text-gray-500">
                      Please retry loading your categories.
                    </p>
                  </td>
                </tr>
              ) : categories.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-5 py-14 text-center">
                    {hasNoCategoriesAtAll ? (
                      <div className="mx-auto flex max-w-sm flex-col items-center">
                        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gray-100 text-gray-500">
                          <FolderOpen size={30} />
                        </div>
                        <h3 className="text-lg font-semibold text-gray-900">
                          No categories yet
                        </h3>
                        <p className="mt-2 text-sm leading-6 text-gray-500">
                          Create your first category to organize your menu items.
                        </p>
                        <button
                          type="button"
                          onClick={openCreateModal}
                          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600"
                        >
                          <Plus size={18} />
                          Add First Category
                        </button>
                      </div>
                    ) : hasActiveSearch ? (
                      <div className="mx-auto flex max-w-sm flex-col items-center">
                        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gray-100 text-gray-500">
                          <SearchX size={30} />
                        </div>
                        <h3 className="text-lg font-semibold text-gray-900">
                          No matching categories found
                        </h3>
                        <p className="mt-2 text-sm leading-6 text-gray-500">
                          We couldn't find any categories matching "{search.trim()}". Try another search term.
                        </p>
                        <button
                          type="button"
                          onClick={handleClearSearch}
                          className="mt-5 text-sm font-medium text-orange-600 hover:text-orange-700"
                        >
                          Clear Search
                        </button>
                      </div>
                    ) : (
                      <div className="mx-auto flex max-w-sm flex-col items-center">
                        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gray-100 text-gray-500">
                          <FilterX size={30} />
                        </div>
                        <h3 className="text-lg font-semibold text-gray-900">
                          No categories match these filters
                        </h3>
                        <p className="mt-2 text-sm leading-6 text-gray-500">
                          No categories match your selected status. Try changing your filters.
                        </p>
                        <button
                          type="button"
                          onClick={clearFilters}
                          className="mt-5 text-sm font-medium text-orange-600 hover:text-orange-700"
                        >
                          Clear Filters
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ) : (
                categories.map((category) => (
                  <tr
                    key={category._id}
                    className="transition hover:bg-gray-50"
                  >
                    <td className="px-5 py-4">
                      <p className="font-medium text-gray-900">
                        {category.name}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-sm text-gray-600">
                      {category.description || "—"}
                    </td>

                    <td className="px-5 py-4 text-sm text-gray-600">
                      {category.displayOrder}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                          category.isActive
                            ? "bg-green-100 text-green-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            category.isActive
                              ? "bg-green-600"
                              : "bg-red-600"
                          }`}
                        />
                        {category.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-sm text-gray-500">
                      {category.createdAt
                        ? new Date(category.createdAt).toLocaleDateString("en-IN")
                        : "—"}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(category)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-600 transition hover:border-orange-200 hover:bg-orange-50 hover:text-orange-600"
                          aria-label={`Edit ${category.name}`}
                        >
                          <Pencil size={14} />
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => openStatusConfirmation(category)}
                          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                            category.isActive
                              ? "bg-red-50 text-red-600 hover:bg-red-100"
                              : "bg-green-50 text-green-700 hover:bg-green-100"
                          }`}
                          aria-label={`${category.isActive ? "Deactivate" : "Activate"} ${category.name}`}
                        >
                          <Power size={14} />
                          {category.isActive ? "Deactivate" : "Activate"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {categories.length > 0 && (
          <div className="flex flex-col gap-3 border-t border-gray-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-gray-500">
              Page {page} of {pagination.totalPages}
              {" · "}
              {pagination.total} categories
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
        )}
      </div>

      {/* Add / Edit modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 px-6 py-5">
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  {modalMode === "edit"
                    ? "Edit Category"
                    : "Add Category"}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  {modalMode === "edit"
                    ? "Update this category's information."
                    : "Create a new menu category."}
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

            <form onSubmit={handleSubmit} className="space-y-5 p-6">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Category Name *
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleFormChange}
                  placeholder="e.g. Classic Pizzas"
                  required
                  minLength={2}
                  maxLength={100}
                  autoFocus
                  className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Description
                </label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleFormChange}
                  placeholder="Optional description"
                  maxLength={500}
                  rows={3}
                  className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Display Order
                </label>
                <input
                  type="number"
                  name="displayOrder"
                  value={formData.displayOrder}
                  onChange={handleFormChange}
                  min={0}
                  step={1}
                  className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                />
              </div>

              {formError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                >
                  <AlertCircle size={18} className="mt-0.5 shrink-0" />
                  <p>{formError}</p>
                </div>
              )}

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
                      <RefreshCw size={16} className="animate-spin" />
                      {modalMode === "edit" ? "Saving..." : "Creating..."}
                    </>
                  ) : (
                    <>
                      {modalMode === "edit" ? (
                        <Pencil size={16} />
                      ) : (
                        <Plus size={17} />
                      )}
                      {modalMode === "edit" ? "Save Changes" : "Create Category"}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Activate / Deactivate confirmation */}
      {selectedCategory && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeStatusConfirmation();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="status-dialog-title"
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="mb-5 flex items-center justify-between">
              <div
                className={`rounded-xl p-3 ${
                  selectedCategory.isActive
                    ? "bg-red-100 text-red-600"
                    : "bg-green-100 text-green-600"
                }`}
              >
                <Power size={22} />
              </div>

              <button
                type="button"
                onClick={closeStatusConfirmation}
                disabled={statusLoading}
                aria-label="Close confirmation"
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 disabled:opacity-50"
              >
                <X size={20} />
              </button>
            </div>

            <h2
              id="status-dialog-title"
              className="text-xl font-bold text-gray-900"
            >
              {selectedCategory.isActive
                ? "Deactivate Category?"
                : "Activate Category?"}
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              Are you sure you want to{" "}
              {selectedCategory.isActive ? "deactivate" : "activate"}{" "}
              <strong className="text-gray-800">
                {selectedCategory.name}
              </strong>
              ?
            </p>

            <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={closeStatusConfirmation}
                disabled={statusLoading}
                className="rounded-lg border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleStatusToggle}
                disabled={statusLoading}
                className={`rounded-lg px-5 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50 ${
                  selectedCategory.isActive
                    ? "bg-red-500 hover:bg-red-600"
                    : "bg-green-600 hover:bg-green-700"
                }`}
              >
                {statusLoading
                  ? "Updating..."
                  : selectedCategory.isActive
                    ? "Yes, Deactivate"
                    : "Yes, Activate"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Categories;
