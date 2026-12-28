import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  SearchX,
  FilterX,
  UtensilsCrossed,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Plus,
  AlertCircle,
  X,
  Pencil,
  Power,
  Image as ImageIcon,
  SlidersHorizontal,
} from "lucide-react";

import menuItemService from "../../services/menuItemService";
import categoryService from "../../services/categoryService";
import Toast from "../../components/common/Toast";

const initialForm = {
  name: "",
  description: "",
  categoryId: "",
  sku: "",
  price: "",
  foodType: "VEG",
  preparationTime: "",
  imageUrl: "",
  isActive: true,
  isAvailable: true,
};

const foodTypeLabels = {
  VEG: "Veg",
  NON_VEG: "Non-Veg",
  EGG: "Egg",
};

const foodTypeColors = {
  VEG: "bg-green-100 text-green-700",
  NON_VEG: "bg-red-100 text-red-700",
  EGG: "bg-amber-100 text-amber-700",
};

const MenuItems = () => {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [listError, setListError] = useState("");

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [foodType, setFoodType] = useState("");
  const [availability, setAvailability] = useState("");
  const [status, setStatus] = useState("");
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState("desc");

  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    totalPages: 1,
    total: 0,
  });

  const limit = 10;

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState("create");
  const [editingItemId, setEditingItemId] = useState(null);

  const [formData, setFormData] = useState(initialForm);
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [imagePreviewError, setImagePreviewError] = useState(false);

  const [selectedItem, setSelectedItem] = useState(null);
  const [statusLoading, setStatusLoading] = useState(false);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 400);

    return () => clearTimeout(timer);
  }, [search]);

  // Fetch categories for filter and form
  useEffect(() => {
  const fetchCategories = async () => {
    try {
      const response = await categoryService.getCategories();
      setCategories(response.categories || []);
    } catch {
      // Silently fail; categories will be empty
    }
  };

    fetchCategories();
  }, []);

  const fetchItems = useCallback(
    async (overrides = {}) => {
      try {
        setLoading(true);
        setListError("");

        const params = {
          page,
          limit,
          ...(debouncedSearch && { search: debouncedSearch }),
          ...(categoryId && { categoryId }),
          ...(foodType && { foodType }),
          ...(availability && { availability }),
          ...(status && { status }),
          sortBy,
          sortOrder,
          ...overrides,
        };

        const response = await menuItemService.getMenuItems(params);
        const list = response.items || [];

        setItems(list);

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
          "Unable to load menu items. Please try again.";

        setListError(message);
        setError(message);
        setItems([]);
      } finally {
        setLoading(false);
      }
    },
    [page, debouncedSearch, categoryId, foodType, availability, status, sortBy, sortOrder]
  );

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  // Reset page when filters change
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, categoryId, foodType, availability, status, sortBy, sortOrder]);

  const handleSearch = (value) => {
    setSearch(value);
  };

  const handleCategoryIdChange = (value) => {
    setCategoryId(value);
  };

  const handleFoodTypeChange = (value) => {
    setFoodType(value);
  };

  const handleAvailabilityChange = (value) => {
    setAvailability(value);
  };

  const handleStatusChange = (value) => {
    setStatus(value);
  };

  const clearFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setCategoryId("");
    setFoodType("");
    setAvailability("");
    setStatus("");
    setSortBy("createdAt");
    setSortOrder("desc");
    setPage(1);
  };

  const handleClearSearch = () => {
    setSearch("");
    setDebouncedSearch("");
    setPage(1);
  };

  const navigateToCustomizations = (itemId) => {
    navigate(`/menu/items/${itemId}/customizations`);
  };

  const hasActiveSearch = Boolean(debouncedSearch);
  const hasActiveFilters = Boolean(categoryId || foodType || availability || status);

  const hasNoItemsAtAll =
    pagination.total === 0 &&
    !hasActiveSearch &&
    !hasActiveFilters;

  const activeCategories = categories.filter((c) => c.isActive);

  const handleFormChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setFormError("");

    if (name === "imageUrl") {
      setImagePreviewError(false);
    }
  };

  const openCreateModal = () => {
    setModalMode("create");
    setEditingItemId(null);
    setFormData(initialForm);
    setFormError("");
    setImagePreviewError(false);
    setIsModalOpen(true);
  };

  const openEditModal = (item) => {
    if (!item?._id) return;

    setModalMode("edit");
    setEditingItemId(item._id);

    setFormData({
      name: item.name || "",
      description: item.description || "",
      categoryId: item.categoryId?._id || item.categoryId || "",
      sku: item.sku || "",
      price: item.price ?? "",
      foodType: item.foodType || "VEG",
      preparationTime: item.preparationTime ?? "",
      imageUrl: item.imageUrl || "",
      isActive: item.isActive ?? true,
      isAvailable: item.isAvailable ?? true,
    });

    setFormError("");
    setImagePreviewError(false);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    if (submitting) return;

    setIsModalOpen(false);
    setModalMode("create");
    setEditingItemId(null);
    setFormData(initialForm);
    setFormError("");
    setImagePreviewError(false);
  };

  const validateForm = () => {
    const name = formData.name.trim();

    if (name.length < 2 || name.length > 120) {
      return "Item name must contain between 2 and 120 characters.";
    }

    if (!formData.categoryId) {
      return "Please select a category.";
    }

    const price = Number(formData.price);

    if (
      formData.price === "" ||
      Number.isNaN(price) ||
      !Number.isFinite(price) ||
      price < 0
    ) {
      return "Price must be a non-negative number.";
    }

    if (!["VEG", "NON_VEG", "EGG"].includes(formData.foodType)) {
      return "Please select a valid food type.";
    }

    if (formData.preparationTime !== "" && formData.preparationTime !== null) {
      const prep = Number(formData.preparationTime);

      if (
        Number.isNaN(prep) ||
        !Number.isInteger(prep) ||
        prep < 1
      ) {
        return "Preparation time must be a positive integer (minutes).";
      }
    }

    if (formData.imageUrl.trim()) {
      try {
        const parsed = new URL(formData.imageUrl.trim());

        if (!["http:", "https:"].includes(parsed.protocol)) {
          return "Image URL must use HTTP or HTTPS.";
        }
      } catch {
        return "Invalid image URL format.";
      }
    }

    if (formData.description && formData.description.length > 1000) {
      return "Description must not exceed 1000 characters.";
    }

    if (formData.sku && formData.sku.trim().length > 50) {
      return "SKU must not exceed 50 characters.";
    }

    return "";
  };

  const buildPayload = () => {
    const payload = {
      name: formData.name.trim(),
      description: formData.description.trim(),
      categoryId: formData.categoryId,
      price: Number(formData.price),
      foodType: formData.foodType,
      isActive: formData.isActive,
      isAvailable: formData.isAvailable,
    };

    if (formData.sku.trim()) {
      payload.sku = formData.sku.trim().toUpperCase();
    } else {
      payload.sku = null;
    }

    if (formData.imageUrl.trim()) {
      payload.imageUrl = formData.imageUrl.trim();
    } else {
      payload.imageUrl = null;
    }

    if (formData.preparationTime !== "" && formData.preparationTime !== null) {
      payload.preparationTime = Number(formData.preparationTime);
    } else {
      payload.preparationTime = null;
    }

    return payload;
  };

  const handleCreateItem = async () => {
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

      await menuItemService.createMenuItem(buildPayload());

      setIsModalOpen(false);
      setFormData(initialForm);
      setModalMode("create");
      setEditingItemId(null);

      setSuccess("Menu item created successfully.");

      await fetchItems({ page: 1 });
      setPage(1);
    } catch (err) {
      setFormError(
        err.response?.data?.message ||
          "Unable to create menu item. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateItem = async () => {
    if (!editingItemId) {
      setFormError("Menu item ID is missing.");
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

      await menuItemService.updateMenuItem(editingItemId, buildPayload());

      setIsModalOpen(false);
      setFormData(initialForm);
      setModalMode("create");
      setEditingItemId(null);

      setSuccess("Menu item updated successfully.");

      await fetchItems();
    } catch (err) {
      setFormError(
        err.response?.data?.message ||
          "Unable to update menu item. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (modalMode === "edit") {
      await handleUpdateItem();
    } else {
      await handleCreateItem();
    }
  };

  const openStatusConfirmation = (item) => {
    if (!item?._id) return;
    setSelectedItem(item);
  };

  const closeStatusConfirmation = () => {
    if (statusLoading) return;
    setSelectedItem(null);
  };

  const handleStatusToggle = async () => {
    if (!selectedItem || statusLoading) return;

    const item = selectedItem;
    const newStatus = !item.isActive;

    try {
      setStatusLoading(true);
      setError("");
      setSuccess("");

      await menuItemService.updateMenuItemStatus(item._id, newStatus);

      setSelectedItem(null);

      setSuccess(
        `${item.name} has been ${
          newStatus ? "activated" : "deactivated"
        } successfully.`
      );

      await fetchItems();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to update item status. Please try again."
      );
    } finally {
      setStatusLoading(false);
    }
  };

  const openAvailabilityConfirmation = (item) => {
    if (!item?._id) return;
    setSelectedItem(item);
  };

  const closeAvailabilityConfirmation = () => {
    if (availabilityLoading) return;
    setSelectedItem(null);
  };

  const handleAvailabilityToggle = async () => {
    if (!selectedItem || availabilityLoading) return;

    const item = selectedItem;
    const newAvailability = !item.isAvailable;

    try {
      setAvailabilityLoading(true);
      setError("");
      setSuccess("");

      await menuItemService.updateMenuItemAvailability(item._id, newAvailability);

      setSelectedItem(null);

      setSuccess(
        `${item.name} has been marked ${
          newAvailability ? "available" : "unavailable"
        } successfully.`
      );

      await fetchItems();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to update item availability. Please try again."
      );
    } finally {
      setAvailabilityLoading(false);
    }
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(price);
  };

  const getCategoryName = (item) => {
    if (item.categoryId && typeof item.categoryId === "object") {
      return item.categoryId.name || "—";
    }

    const cat = categories.find((c) => c._id === item.categoryId);
    return cat ? cat.name : "—";
  };

  const availableCount = items.filter((i) => i.isAvailable).length;
  const unavailableCount = items.filter((i) => !i.isAvailable).length;
  const activeCount = items.filter((i) => i.isActive).length;

  const imagePreviewUrl = formData.imageUrl.trim();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Menu Items
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage your restaurant's products, pricing and availability.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="flex items-center justify-center gap-2 rounded-lg bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600"
        >
          <Plus size={18} />
          Add Menu Item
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
              onClick={() => fetchItems()}
              disabled={loading}
              className="shrink-0 rounded-lg border border-gray-200 px-3 py-2 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
            >
              Retry
            </button>
          )}
        </div>
      )}

      {/* Summary */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
              <UtensilsCrossed size={24} />
            </div>
            <div>
              <p className="text-sm text-gray-500">Total Items</p>
              <h2 className="text-2xl font-bold text-gray-900">
                {loading ? "..." : pagination.total}
              </h2>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-green-100 text-green-600">
              <UtensilsCrossed size={24} />
            </div>
            <div>
              <p className="text-sm text-gray-500">Active (page)</p>
              <h2 className="text-2xl font-bold text-gray-900">
                {loading ? "..." : activeCount}
              </h2>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
              <UtensilsCrossed size={24} />
            </div>
            <div>
              <p className="text-sm text-gray-500">Available (page)</p>
              <h2 className="text-2xl font-bold text-gray-900">
                {loading ? "..." : availableCount}
              </h2>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-100 text-red-600">
              <UtensilsCrossed size={24} />
            </div>
            <div>
              <p className="text-sm text-gray-500">Unavailable (page)</p>
              <h2 className="text-2xl font-bold text-gray-900">
                {loading ? "..." : unavailableCount}
              </h2>
            </div>
          </div>
        </div>
      </div>

      {/* Search and filters */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-5">
          <div className="relative">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder="Search by item name..."
              className="w-full rounded-lg border border-gray-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
            />
          </div>

          <select
            value={categoryId}
            onChange={(e) => handleCategoryIdChange(e.target.value)}
            className="rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-orange-500"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat._id} value={cat._id}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            value={foodType}
            onChange={(e) => handleFoodTypeChange(e.target.value)}
            className="rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-orange-500"
          >
            <option value="">All Food Types</option>
            <option value="VEG">Veg</option>
            <option value="NON_VEG">Non-Veg</option>
            <option value="EGG">Egg</option>
          </select>

          <select
            value={availability}
            onChange={(e) => handleAvailabilityChange(e.target.value)}
            className="rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-orange-500"
          >
            <option value="">All Availability</option>
            <option value="available">Available</option>
            <option value="unavailable">Unavailable</option>
          </select>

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

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <select
            value={`${sortBy}-${sortOrder}`}
            onChange={(e) => {
              const [field, order] = e.target.value.split("-");
              setSortBy(field);
              setSortOrder(order);
            }}
            className="rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-orange-500"
          >
            <option value="createdAt-desc">Newest First</option>
            <option value="createdAt-asc">Oldest First</option>
            <option value="name-asc">Name (A-Z)</option>
            <option value="name-desc">Name (Z-A)</option>
            <option value="price-asc">Price (Low to High)</option>
            <option value="price-desc">Price (High to Low)</option>
          </select>

          <button
            type="button"
            onClick={clearFilters}
            className="text-sm font-medium text-orange-600 hover:text-orange-700"
          >
            Clear filters
          </button>
        </div>
      </div>

      {/* Menu items table */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
          <div>
            <h2 className="font-semibold text-gray-900">Menu Items</h2>
            <p className="mt-1 text-xs text-gray-500">
              Manage your restaurant's menu products.
            </p>
          </div>

          <button
            type="button"
            onClick={() => fetchItems()}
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
          <table className="w-full min-w-[900px] text-left">
            <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-5 py-4 font-semibold">Item</th>
                <th className="px-5 py-4 font-semibold">Category</th>
                <th className="px-5 py-4 font-semibold">Price</th>
                <th className="px-5 py-4 font-semibold">Type</th>
                <th className="px-5 py-4 font-semibold">Prep Time</th>
                <th className="px-5 py-4 font-semibold">Status</th>
                <th className="px-5 py-4 font-semibold">Availability</th>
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
                      <div className="flex items-center gap-3">
                        <div className="h-12 w-12 rounded-lg bg-gray-200" />
                        <div className="space-y-2">
                          <div className="h-3 w-32 rounded bg-gray-200" />
                          <div className="h-3 w-44 rounded bg-gray-100" />
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="h-3 w-20 rounded bg-gray-200" />
                    </td>
                    <td className="px-5 py-4">
                      <div className="h-3 w-16 rounded bg-gray-200" />
                    </td>
                    <td className="px-5 py-4">
                      <div className="h-6 w-16 rounded-full bg-gray-200" />
                    </td>
                    <td className="px-5 py-4">
                      <div className="h-3 w-12 rounded bg-gray-200" />
                    </td>
                    <td className="px-5 py-4">
                      <div className="h-6 w-16 rounded-full bg-gray-200" />
                    </td>
                    <td className="px-5 py-4">
                      <div className="h-6 w-20 rounded-full bg-gray-200" />
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <div className="h-8 w-16 rounded-lg bg-gray-200" />
                        <div className="h-8 w-20 rounded-lg bg-gray-200" />
                      </div>
                    </td>
                  </tr>
                ))
              ) : listError ? (
                <tr>
                  <td colSpan="8" className="px-5 py-12 text-center">
                    <AlertCircle
                      className="mx-auto mb-3 text-red-400"
                      size={32}
                    />
                    <p className="font-medium text-gray-700">
                      Unable to display menu items
                    </p>
                    <p className="mt-1 text-sm text-gray-500">
                      Please retry loading your menu items.
                    </p>
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan="8" className="px-5 py-14 text-center">
                    {hasNoItemsAtAll ? (
                      <div className="mx-auto flex max-w-sm flex-col items-center">
                        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gray-100 text-gray-500">
                          <UtensilsCrossed size={30} />
                        </div>
                        <h3 className="text-lg font-semibold text-gray-900">
                          No menu items yet
                        </h3>
                        <p className="mt-2 text-sm leading-6 text-gray-500">
                          Create your first menu item to start building your menu.
                        </p>
                        <button
                          type="button"
                          onClick={openCreateModal}
                          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600"
                        >
                          <Plus size={18} />
                          Add First Menu Item
                        </button>
                      </div>
                    ) : hasActiveSearch ? (
                      <div className="mx-auto flex max-w-sm flex-col items-center">
                        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gray-100 text-gray-500">
                          <SearchX size={30} />
                        </div>
                        <h3 className="text-lg font-semibold text-gray-900">
                          No matching items found
                        </h3>
                        <p className="mt-2 text-sm leading-6 text-gray-500">
                          We couldn't find any items matching "{debouncedSearch}". Try another search term.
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
                          No items match these filters
                        </h3>
                        <p className="mt-2 text-sm leading-6 text-gray-500">
                          No menu items match your selected filters. Try changing your filters.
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
                items.map((item) => (
                  <tr
                    key={item._id}
                    className="transition hover:bg-gray-50"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-gray-100">
                          {item.imageUrl ? (
                            <img
                              src={item.imageUrl}
                              alt={item.name}
                              className="h-full w-full object-cover"
                              onError={(e) => {
                                e.target.style.display = "none";
                                e.target.nextSibling.style.display = "flex";
                              }}
                            />
                          ) : null}
                          <div
                            className={`h-full w-full items-center justify-center text-gray-400 ${
                              item.imageUrl ? "hidden" : "flex"
                            }`}
                          >
                            <ImageIcon size={20} />
                          </div>
                        </div>

                        <div>
                          <p className="font-medium text-gray-900">
                            {item.name}
                          </p>
                          {item.description && (
                            <p className="text-sm text-gray-500 line-clamp-1">
                              {item.description}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4 text-sm text-gray-600">
                      {getCategoryName(item)}
                    </td>

                    <td className="px-5 py-4 text-sm font-semibold text-gray-800">
                      {formatPrice(item.price)}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          foodTypeColors[item.foodType] ||
                          "bg-gray-100 text-gray-700"
                        }`}
                      >
                        {foodTypeLabels[item.foodType] || item.foodType}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-sm text-gray-600">
                      {item.preparationTime
                        ? `${item.preparationTime} min`
                        : "—"}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                          item.isActive
                            ? "bg-green-100 text-green-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            item.isActive
                              ? "bg-green-600"
                              : "bg-red-600"
                          }`}
                        />
                        {item.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                          item.isAvailable
                            ? "bg-blue-100 text-blue-700"
                            : "bg-amber-100 text-amber-700"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            item.isAvailable
                              ? "bg-blue-600"
                              : "bg-amber-600"
                          }`}
                        />
                        {item.isAvailable ? "Available" : "Unavailable"}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-600 transition hover:border-orange-200 hover:bg-orange-50 hover:text-orange-600"
                          aria-label={`Edit ${item.name}`}
                        >
                          <Pencil size={14} />
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => openAvailabilityConfirmation(item)}
                          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                            item.isAvailable
                              ? "bg-amber-50 text-amber-700 hover:bg-amber-100"
                              : "bg-blue-50 text-blue-700 hover:bg-blue-100"
                          }`}
                          aria-label={`${item.isAvailable ? "Mark unavailable" : "Mark available"} ${item.name}`}
                        >
                          <Power size={14} />
                          {item.isAvailable ? "Unavailable" : "Available"}
                        </button>

                        <button
                          type="button"
                          onClick={() => openStatusConfirmation(item)}
                          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                            item.isActive
                              ? "bg-red-50 text-red-600 hover:bg-red-100"
                              : "bg-green-50 text-green-700 hover:bg-green-100"
                          }`}
                          aria-label={`${item.isActive ? "Deactivate" : "Activate"} ${item.name}`}
                        >
                          <Power size={14} />
                          {item.isActive ? "Deactivate" : "Activate"}
                        </button>

                        <button
                          type="button"
                          onClick={() => navigateToCustomizations(item._id)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600"
                          aria-label={`Manage customizations for ${item.name}`}
                        >
                          <SlidersHorizontal size={14} />
                          Customize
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
        {items.length > 0 && (
          <div className="flex flex-col gap-3 border-t border-gray-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-gray-500">
              Page {page} of {pagination.totalPages}
              {" · "}
              {pagination.total} items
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
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 px-6 py-5">
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  {modalMode === "edit"
                    ? "Edit Menu Item"
                    : "Add Menu Item"}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  {modalMode === "edit"
                    ? "Update this menu item's information."
                    : "Create a new menu item."}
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
              {/* Name */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Item Name *
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleFormChange}
                  placeholder="e.g. Margherita Pizza"
                  required
                  minLength={2}
                  maxLength={120}
                  autoFocus
                  className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                />
              </div>

              {/* Category */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Category *
                </label>
                <select
                  name="categoryId"
                  value={formData.categoryId}
                  onChange={handleFormChange}
                  required
                  className="w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-orange-500"
                >
                  <option value="">Select a category</option>
                  {activeCategories.map((cat) => (
                    <option key={cat._id} value={cat._id}>
                      {cat.name}
                    </option>
                  ))}
                  {modalMode === "edit" &&
                    formData.categoryId &&
                    !activeCategories.find(
                      (c) => c._id === formData.categoryId
                    ) && (
                      <option value={formData.categoryId} disabled>
                        {categories.find(
                          (c) => c._id === formData.categoryId
                        )?.name || "Current category (inactive)"}
                      </option>
                    )}
                </select>
                {modalMode === "edit" &&
                  formData.categoryId &&
                  !activeCategories.find(
                    (c) => c._id === formData.categoryId
                  ) && (
                    <p className="mt-1.5 text-xs text-amber-600">
                      This item's current category is inactive. Select an active
                      category to reassign.
                    </p>
                  )}
              </div>

              {/* Price and Food Type row */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Price (INR) *
                  </label>
                  <input
                    type="number"
                    name="price"
                    value={formData.price}
                    onChange={handleFormChange}
                    placeholder="0"
                    min={0}
                    step="0.01"
                    required
                    className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Food Type *
                  </label>
                  <select
                    name="foodType"
                    value={formData.foodType}
                    onChange={handleFormChange}
                    required
                    className="w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-orange-500"
                  >
                    <option value="VEG">Veg</option>
                    <option value="NON_VEG">Non-Veg</option>
                    <option value="EGG">Egg</option>
                  </select>
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Description
                </label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleFormChange}
                  placeholder="Optional description"
                  maxLength={1000}
                  rows={3}
                  className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                />
              </div>

              {/* SKU and Prep Time row */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    SKU
                  </label>
                  <input
                    type="text"
                    name="sku"
                    value={formData.sku}
                    onChange={handleFormChange}
                    placeholder="e.g. PIZ-MAR-001"
                    maxLength={50}
                    className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Preparation Time (minutes)
                  </label>
                  <input
                    type="number"
                    name="preparationTime"
                    value={formData.preparationTime}
                    onChange={handleFormChange}
                    placeholder="e.g. 15"
                    min={1}
                    step={1}
                    className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                  />
                </div>
              </div>

              {/* Image URL */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Image URL
                </label>
                <input
                  type="url"
                  name="imageUrl"
                  value={formData.imageUrl}
                  onChange={handleFormChange}
                  placeholder="https://example.com/image.jpg"
                  className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                />

                {/* Image preview */}
                {imagePreviewUrl && (
                  <div className="mt-3">
                    <p className="mb-2 text-xs font-medium text-gray-500">
                      Image Preview
                    </p>
                    <div className="flex h-32 w-32 items-center justify-center overflow-hidden rounded-lg border border-gray-200 bg-gray-50">
                      {imagePreviewError ? (
                        <div className="flex flex-col items-center gap-1 text-gray-400">
                          <ImageIcon size={24} />
                          <span className="text-xs">Failed to load</span>
                        </div>
                      ) : (
                        <img
                          src={imagePreviewUrl}
                          alt="Preview"
                          className="h-full w-full object-cover"
                          onError={() => setImagePreviewError(true)}
                          onLoad={() => setImagePreviewError(false)}
                        />
                      )}
                    </div>
                  </div>
                )}

                {!imagePreviewUrl && (
                  <div className="mt-3">
                    <p className="mb-2 text-xs font-medium text-gray-500">
                      Image Preview
                    </p>
                    <div className="flex h-32 w-32 items-center justify-center rounded-lg border border-gray-200 bg-gray-50 text-gray-400">
                      <ImageIcon size={24} />
                    </div>
                  </div>
                )}
              </div>

              {/* Status toggles */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="isActive"
                    name="isActive"
                    checked={formData.isActive}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        isActive: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 rounded border-gray-300 text-orange-500 focus:ring-orange-500"
                  />
                  <label
                    htmlFor="isActive"
                    className="text-sm font-medium text-gray-700"
                  >
                    Active
                  </label>
                </div>

                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="isAvailable"
                    name="isAvailable"
                    checked={formData.isAvailable}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        isAvailable: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 rounded border-gray-300 text-orange-500 focus:ring-orange-500"
                  />
                  <label
                    htmlFor="isAvailable"
                    className="text-sm font-medium text-gray-700"
                  >
                    Available
                  </label>
                </div>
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
                      {modalMode === "edit"
                        ? "Save Changes"
                        : "Create Menu Item"}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Status confirmation */}
      {selectedItem && !availabilityLoading && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeStatusConfirmation();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="mb-5 flex items-center justify-between">
              <div
                className={`rounded-xl p-3 ${
                  selectedItem.isActive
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

            <h2 className="text-xl font-bold text-gray-900">
              {selectedItem.isActive
                ? "Deactivate Menu Item?"
                : "Activate Menu Item?"}
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              Are you sure you want to{" "}
              {selectedItem.isActive ? "deactivate" : "activate"}{" "}
              <strong className="text-gray-800">
                {selectedItem.name}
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
                  selectedItem.isActive
                    ? "bg-red-500 hover:bg-red-600"
                    : "bg-green-600 hover:bg-green-700"
                }`}
              >
                {statusLoading
                  ? "Updating..."
                  : selectedItem.isActive
                    ? "Yes, Deactivate"
                    : "Yes, Activate"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Availability confirmation */}
      {selectedItem && !statusLoading && availabilityLoading === false && selectedItem && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeAvailabilityConfirmation();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="mb-5 flex items-center justify-between">
              <div
                className={`rounded-xl p-3 ${
                  selectedItem.isAvailable
                    ? "bg-amber-100 text-amber-600"
                    : "bg-blue-100 text-blue-600"
                }`}
              >
                <Power size={22} />
              </div>

              <button
                type="button"
                onClick={closeAvailabilityConfirmation}
                disabled={availabilityLoading}
                aria-label="Close confirmation"
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 disabled:opacity-50"
              >
                <X size={20} />
              </button>
            </div>

            <h2 className="text-xl font-bold text-gray-900">
              {selectedItem.isAvailable
                ? "Mark as Unavailable?"
                : "Mark as Available?"}
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              Are you sure you want to mark{" "}
              <strong className="text-gray-800">
                {selectedItem.name}
              </strong>{" "}
              as {selectedItem.isAvailable ? "unavailable" : "available"}?
            </p>

            <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={closeAvailabilityConfirmation}
                disabled={availabilityLoading}
                className="rounded-lg border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleAvailabilityToggle}
                disabled={availabilityLoading}
                className={`rounded-lg px-5 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50 ${
                  selectedItem.isAvailable
                    ? "bg-amber-500 hover:bg-amber-600"
                    : "bg-blue-600 hover:bg-blue-700"
                }`}
              >
                {availabilityLoading
                  ? "Updating..."
                  : selectedItem.isAvailable
                    ? "Yes, Mark Unavailable"
                    : "Yes, Mark Available"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MenuItems;
