import { useCallback, useEffect, useState } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  Power,
  ChevronLeft,
  RefreshCw,
  AlertCircle,
  X,
  SlidersHorizontal,
  LayoutGrid,
  ShieldAlert,
} from "lucide-react";
import { useParams, useNavigate } from "react-router-dom";

import menuItemService from "../../services/menuItemService";
import Toast from "../../components/common/Toast";

const initialGroupForm = {
  name: "",
  description: "",
  selectionType: "single",
  isRequired: false,
  minSelections: 1,
  maxSelections: 1,
  isActive: true,
  sortOrder: 0,
  options: [
    {
      name: "",
      description: "",
      additionalPrice: 0,
      isAvailable: true,
      isDefault: true,
      sortOrder: 0,
    },
  ],
};

const selectionTypeLabels = {
  single: "Single Select",
  multiple: "Multiple Select",
};

const formatPrice = (price) => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(price || 0);
};

const Customizations = () => {
  const { itemId } = useParams();
  const navigate = useNavigate();

  const [itemName, setItemName] = useState("");
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState("create");
  const [editingGroupId, setEditingGroupId] = useState(null);

  const [formData, setFormData] = useState(initialGroupForm);
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [deletingGroupId, setDeletingGroupId] = useState(null);
  const [statusLoadingIds, setStatusLoadingIds] = useState(new Set());
  const [optionLoadingIds, setOptionLoadingIds] = useState(new Set());

  const fetchGroups = useCallback(async () => {
    try {
      setLoading(true);
      setListError("");

      const response = await menuItemService.getCustomizationGroups(itemId);
      const data = response.groups || [];

      setGroups(data);
    } catch (err) {
      const message =
        err.response?.data?.message ||
        "Unable to load customization groups. Please try again.";
      setListError(message);
      setError(message);
      setGroups([]);
    } finally {
      setLoading(false);
    }
  }, [itemId]);

  useEffect(() => {
    fetchGroups();
  }, [fetchGroups]);

  const handleClose = () => {
    setIsModalOpen(false);
    setModalMode("create");
    setEditingGroupId(null);
    setFormData(initialGroupForm);
    setFormError("");
  };

  const openCreateModal = () => {
    setModalMode("create");
    setEditingGroupId(null);
    setFormData(initialGroupForm);
    setFormError("");
    setIsModalOpen(true);
  };

  const openEditModal = (group) => {
    if (!group?._id) return;

    setModalMode("edit");
    setEditingGroupId(group._id);

    setFormData({
      name: group.name || "",
      description: group.description || "",
      selectionType: group.selectionType || "single",
      isRequired: group.isRequired ?? false,
      minSelections: group.minSelections ?? 0,
      maxSelections: group.maxSelections ?? 1,
      isActive: group.isActive ?? true,
      sortOrder: group.sortOrder ?? 0,
      options: (group.options || []).map((opt) => ({
        _id: opt._id || "",
        name: opt.name || "",
        description: opt.description || "",
        additionalPrice: opt.additionalPrice ?? 0,
        isAvailable: opt.isAvailable !== false,
        isDefault: opt.isDefault ?? false,
        sortOrder: opt.sortOrder ?? 0,
      })),
    });

    setFormError("");
    setIsModalOpen(true);
  };

  const addOption = () => {
    setFormData((prev) => ({
      ...prev,
      options: [
        ...prev.options,
        {
          name: "",
          description: "",
          additionalPrice: 0,
          isAvailable: true,
          isDefault: false,
          sortOrder: prev.options.length,
        },
      ],
    }));
  };

  const removeOption = (index) => {
    setFormData((prev) => ({
      ...prev,
      options: prev.options.filter((_, i) => i !== index),
    }));
  };

  const handleOptionChange = (optionIndex, field, value) => {
    setFormData((prev) => {
      const options = [...prev.options];
      options[optionIndex] = {
        ...options[optionIndex],
        [field]: value,
      };
      return { ...prev, options };
    });
  };

  const handleFormChange = (e) => {
    const { name, value, type, checked } = e.target;
    const val = type === "checkbox" ? checked : value;

    setFormData((prev) => ({
      ...prev,
      [name]: val,
    }));

    setFormError("");
  };

  const validateForm = () => {
    const name = formData.name.trim();

    if (!name || name.length < 1 || name.length > 100) {
      return "Group name must contain between 1 and 100 characters.";
    }

    if (formData.options.length === 0) {
      return "At least one option is required.";
    }

    const optionNames = new Set();
    let defaultCount = 0;

    for (const opt of formData.options) {
      const trimmed = opt.name.trim();

      if (!trimmed) {
        return "Option name is required.";
      }

      if (trimmed.length > 100) {
        return "Option name must not exceed 100 characters.";
      }

      if (optionNames.has(trimmed)) {
        return `Duplicate option name: "${trimmed}".`;
      }

      optionNames.add(trimmed);

      const price = Number(opt.additionalPrice);
      if (
        opt.additionalPrice !== "" &&
        (Number.isNaN(price) || !Number.isFinite(price) || price < 0)
      ) {
        return "Additional price must be a non-negative number.";
      }

      if (opt.isDefault) {
        defaultCount += 1;
      }
    }

    if (
      formData.selectionType === "single" &&
      defaultCount > 1
    ) {
      return "Single-select groups can have at most one default option.";
    }

    if (
      formData.selectionType === "multiple" &&
      defaultCount > (formData.maxSelections || 1)
    ) {
      return "Default selections cannot exceed maxSelections.";
    }

    const min = Number(formData.minSelections);
    const max = Number(formData.maxSelections);

    if (Number.isNaN(min) || !Number.isInteger(min) || min < 0) {
      return "minSelections must be a non-negative integer.";
    }

    if (Number.isNaN(max) || !Number.isInteger(max) || max < 1) {
      return "maxSelections must be a positive integer.";
    }

    if (max < min) {
      return "maxSelections must be greater than or equal to minSelections.";
    }

    if (formData.isRequired && min < 1) {
      return "Required groups must have minSelections of at least 1.";
    }

    if (formData.selectionType === "single" && max !== 1) {
      return "Single-select groups must have maxSelections equal to 1.";
    }

    if (formData.selectionType === "single" && min > 1) {
      return "Single-select groups cannot have minSelections greater than 1.";
    }

    return "";
  };

  const buildPayload = () => {
    return {
      name: formData.name.trim(),
      description: formData.description.trim(),
      selectionType: formData.selectionType,
      isRequired: formData.isRequired,
      minSelections: Number(formData.minSelections),
      maxSelections: Number(formData.maxSelections),
      isActive: formData.isActive,
      sortOrder: Number(formData.sortOrder) || 0,
      options: formData.options.map((opt) => ({
        name: opt.name.trim(),
        description: opt.description.trim(),
        additionalPrice:
          opt.additionalPrice === "" || opt.additionalPrice === null
            ? 0
            : Number(opt.additionalPrice),
        isAvailable: opt.isAvailable !== false,
        isDefault: opt.isDefault === true,
        sortOrder: Number(opt.sortOrder) || 0,
      })),
    };
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const validationError = validateForm();

    if (validationError) {
      setFormError(validationError);
      return;
    }

    try {
      setSubmitting(true);
      setFormError("");
      setError("");

      const payload = buildPayload();

      if (modalMode === "edit" && editingGroupId) {
        await menuItemService.updateCustomizationGroup(
          itemId,
          editingGroupId,
          payload
        );

        setSuccess("Customization group updated successfully.");
      } else {
        await menuItemService.createCustomizationGroup(itemId, payload);

        setSuccess("Customization group created successfully.");
      }

      handleClose();
      await fetchGroups();
    } catch (err) {
      setFormError(
        err.response?.data?.message ||
          "Unable to save customization group. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteGroup = async () => {
    if (!deletingGroupId) return;

    try {
      setError("");
      setSuccess("");

      await menuItemService.deleteCustomizationGroup(itemId, deletingGroupId);

      setSuccess("Customization group deleted successfully.");
      setDeletingGroupId(null);
      await fetchGroups();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to delete customization group. Please try again."
      );
    }
  };

  const closeDelete = () => {
    setDeletingGroupId(null);
  };

  const handleToggleGroupStatus = async (group, isActive) => {
    const id = group._id;
    setStatusLoadingIds((prev) => new Set([...prev, id]));

    try {
      setError("");
      setSuccess("");

      await menuItemService.updateCustomizationGroupStatus(
        itemId,
        id,
        isActive
      );

      setSuccess(
        `Customization group "${
          group.name
        }" ${isActive ? "activated" : "deactivated"} successfully.`
      );

      await fetchGroups();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to update group status. Please try again."
      );
    } finally {
      setStatusLoadingIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  const handleToggleOptionStatus = async (
    groupId,
    optionId,
    option,
    isAvailable
  ) => {
    setOptionLoadingIds((prev) => new Set([...prev, optionId]));

    try {
      setError("");
      setSuccess("");

      await menuItemService.updateCustomizationOptionStatus(
        itemId,
        groupId,
        optionId,
        isAvailable
      );

      setSuccess(
        `Option "${
          option.name
        }" ${isAvailable ? "marked available" : "marked unavailable"} successfully.`
      );

      await fetchGroups();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to update option status. Please try again."
      );
    } finally {
      setOptionLoadingIds((prev) => {
        const next = new Set(prev);
        next.delete(optionId);
        return next;
      });
    }
  };

  const goBack = () => {
    navigate(-1);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <button
            type="button"
            onClick={goBack}
            className="inline-flex items-center gap-2 text-sm font-medium text-orange-600 hover:text-orange-700 transition"
          >
            <ChevronLeft size={16} />
            Back to Menu Items
          </button>

          <h1 className="text-2xl font-bold text-gray-900 mt-2">
            Customization Options
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage add-on options and variants for this menu item.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          disabled={loading}
          className="flex items-center justify-center gap-2 rounded-lg bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          <Plus size={18} />
          Add Group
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
              onClick={fetchGroups}
              disabled={loading}
              className="shrink-0 rounded-lg border border-gray-200 px-3 py-2 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
            >
              Retry
            </button>
          )}
        </div>
      )}

      {/* Summary */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
              <SlidersHorizontal size={24} />
            </div>
            <div>
              <p className="text-sm text-gray-500">Total Groups</p>
              <h2 className="text-2xl font-bold text-gray-900">
                {loading ? "..." : groups.length}
              </h2>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-green-100 text-green-600">
              <LayoutGrid size={24} />
            </div>
            <div>
              <p className="text-sm text-gray-500">Active Groups</p>
              <h2 className="text-2xl font-bold text-gray-900">
                {loading
                  ? "..."
                  : groups.filter((g) => g.isActive).length}
              </h2>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-100 text-purple-600">
              <ShieldAlert size={24} />
            </div>
            <div>
              <p className="text-sm text-gray-500">Total Options</p>
              <h2 className="text-2xl font-bold text-gray-900">
                {loading
                  ? "..."
                  : groups.reduce((sum, g) => sum + (g.options || []).length, 0)}
              </h2>
            </div>
          </div>
        </div>
      </div>

      {/* Groups list */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
          <div>
            <h2 className="font-semibold text-gray-900">Customization Groups</h2>
            <p className="mt-1 text-xs text-gray-500">
              Configure add-on options and pricing.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchGroups}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        <div className="overflow-x-auto">
          {loading ? (
            Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="p-5 animate-pulse">
                <div className="h-4 w-48 rounded bg-gray-200 mb-3" />
                <div className="h-3 w-64 rounded bg-gray-200 mb-2" />
                <div className="h-3 w-40 rounded bg-gray-100" />
              </div>
            ))
          ) : listError ? (
            <div className="px-5 py-16 text-center">
              <AlertCircle className="mx-auto mb-4 text-red-400" size={40} />
              <h3 className="text-lg font-semibold text-gray-900">
                Unable to display customization groups
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                Please retry loading your customization groups.
              </p>
              <button
                type="button"
                onClick={fetchGroups}
                disabled={loading}
                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <RefreshCw size={16} />
                Retry
              </button>
            </div>
          ) : groups.length === 0 ? (
            <div className="px-5 py-16 text-center">
              <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-2xl bg-gray-100 text-gray-500 mx-auto">
                <SlidersHorizontal size={32} />
              </div>
              <h3 className="text-lg font-semibold text-gray-900">
                No customization groups yet
              </h3>
              <p className="mt-2 text-sm leading-6 text-gray-500">
                Add customization groups to offer add-on options like size,
                toppings, or extras for this item.
              </p>
              <button
                type="button"
                onClick={openCreateModal}
                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600"
              >
                <Plus size={18} />
                Add First Group
              </button>
            </div>
          ) : (
            groups.map((group) => (
              <div
                key={group._id}
                className="border-b border-gray-50 last:border-0"
              >
                <div className="px-5 py-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-gray-900 truncate">
                          {group.name}
                        </h3>
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            group.isActive
                              ? "bg-green-100 text-green-700"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {group.isActive ? "Active" : "Inactive"}
                        </span>
                        <span
                          className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold bg-blue-50 text-blue-600"
                        >
                          {group.selectionType === "single"
                            ? "Single"
                            : "Multiple"
                        } Select</span>
                        {group.isRequired && (
                          <span
                            className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold bg-amber-50 text-amber-600"
                          >
                            Required
                          </span>
                        )}
                      </div>

                      {group.description && (
                        <p className="mt-1 text-sm text-gray-500 line-clamp-1">
                          {group.description}
                        </p>
                      )}

                      <div className="flex items-center gap-3 text-xs text-gray-500">
                        <span>
                          Min: {group.minSelections} · Max: {group.maxSelections}
                        </span>
                        <span>
                          {group.options.length} option(s)
                        </span>
                        <span>Sort: {group.sortOrder}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditModal(group)}
                        className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
                        aria-label={`Edit ${group.name}`}
                      >
                        <Pencil size={16} />
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          handleToggleGroupStatus(
                            group,
                            !group.isActive
                          )
                        }
                        disabled={statusLoadingIds.has(group._id)}
                        className={`rounded-lg p-2 transition ${
                          group.isActive
                            ? "text-red-600 hover:bg-red-50"
                            : "text-green-600 hover:bg-green-50"
                        }`}
                        aria-label={
                          group.isActive
                            ? `Deactivate ${group.name}`
                            : `Activate ${group.name}`
                        }
                      >
                        {statusLoadingIds.has(group._id) ? (
                          <RefreshCw size={14} className="animate-spin" />
                        ) : (
                          <Power size={16} />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => setDeletingGroupId(group._id)}
                        className="rounded-lg p-2 text-gray-400 transition hover:bg-red-50 hover:text-red-600"
                        aria-label={`Delete ${group.name}`}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Options */}
                <div className="border-t border-gray-50">
                  <div className="px-5 py-3 border-b border-gray-50 flex items-center justify-between bg-gray-50">
                    <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Options
                    </p>
                    <span className="text-xs text-gray-400">
                      {group.options.length} option(s)
                    </span>
                  </div>

                  <div className="divide-y divide-gray-50">
                    {(group.options || []).map((option) => (
                      <div
                        key={option._id || option.name}
                        className="px-5 py-3 flex items-center justify-between"
                      >
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <h4 className="font-medium text-gray-900 truncate">
                              {option.name}
                            </h4>
                            {option.isDefault && (
                              <span
                                className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold bg-orange-100 text-orange-700"
                              >
                                Default
                              </span>
                            )}
                            {!option.isAvailable && (
                              <span
                                className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold bg-gray-100 text-gray-600"
                              >
                                Unavailable
                              </span>
                            )}
                          </div>

                          {option.description && (
                            <p className="text-sm text-gray-500 line-clamp-1">
                              {option.description}
                            </p>
                          )}

                          <div className="flex items-center gap-3 text-xs text-gray-500">
                            <span>{formatPrice(option.additionalPrice)}</span>
                            <span>Sort: {option.sortOrder}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              handleToggleOptionStatus(
                                group._id,
                                option._id || "",
                                option,
                                !option.isAvailable
                            )}
                            disabled={optionLoadingIds.has(option._id || "")}
                            className={`rounded-lg p-2 transition ${
                              option.isAvailable
                                ? "text-amber-600 hover:bg-amber-50"
                                : "text-blue-600 hover:bg-blue-50"
                            }`}
                            aria-label={
                              option.isAvailable
                                ? `Mark ${option.name} unavailable`
                                : `Mark ${option.name} available`
                            }
                          >
                            {optionLoadingIds.has(option._id || "") ? (
                              <RefreshCw size={14} className="animate-spin" />
                            ) : option.isAvailable ? (
                              <Power size={16} />
                            ) : (
                              <Power size={16} />
                            )}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Delete confirmation */}
      {deletingGroupId && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeDelete();
          }}
        >
          <div className="rounded-2xl bg-white shadow-2xl p-6 max-w-sm w-full">
            <div className="flex items-center gap-3 mb-4">
              <AlertCircle className="text-red-500" size={24} />
              <h3 className="text-lg font-bold text-gray-900">
                Delete Customization Group
              </h3>
            </div>
            <p className="text-sm text-gray-600 mb-6">
              This action cannot be undone. All options in this group will be
              removed.
            </p>
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={closeDelete}
                className="rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-600 transition hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteGroup}
                disabled={submitting}
                className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                Delete Group
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) handleClose();
          }}
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 px-6 py-5">
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  {modalMode === "edit"
                    ? "Edit Customization Group"
                    : "Add Customization Group"}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  {modalMode === "edit"
                    ? "Update this customization group's details."
                    : "Create a new customization group."}
                </p>
              </div>

              <button
                type="button"
                onClick={handleClose}
                disabled={submitting}
                className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50"
                aria-label="Close modal"
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 p-6">
              {/* Group Name */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Group Name *
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleFormChange}
                  placeholder="e.g. Size, Toppings, Extras"
                  required
                  minLength={1}
                  maxLength={100}
                  autoFocus
                  className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                />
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
                  maxLength={500}
                  rows={2}
                  className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                />
              </div>

              {/* Selection Type and Required row */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Selection Type *
                  </label>
                  <select
                    name="selectionType"
                    value={formData.selectionType}
                    onChange={handleFormChange}
                    required
                    className="w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-orange-500"
                  >
                    <option value="single">Single Select</option>
                    <option value="multiple">Multiple Select</option>
                  </select>
                </div>

                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="isRequired"
                    name="isRequired"
                    checked={formData.isRequired}
                    onChange={handleFormChange}
                    className="h-4 w-4 rounded border-gray-300 text-orange-500 focus:ring-orange-500"
                  />
                  <label
                    htmlFor="isRequired"
                    className="text-sm font-medium text-gray-700"
                  >
                    Required
                  </label>
                </div>
              </div>

              {/* Min and Max Selections row */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Min Selections
                  </label>
                  <input
                    type="number"
                    name="minSelections"
                    value={formData.minSelections}
                    onChange={handleFormChange}
                    placeholder="0"
                    min={0}
                    step={1}
                    className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Max Selections *
                  </label>
                  <input
                    type="number"
                    name="maxSelections"
                    value={formData.maxSelections}
                    onChange={handleFormChange}
                    placeholder="1"
                    min={1}
                    step={1}
                    required
                    className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                  />
                </div>
              </div>

              {/* Sort Order and Active row */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Sort Order
                  </label>
                  <input
                    type="number"
                    name="sortOrder"
                    value={formData.sortOrder}
                    onChange={handleFormChange}
                    placeholder="0"
                    min={0}
                    step={1}
                    className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                  />
                </div>

                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="isActive"
                    name="isActive"
                    checked={formData.isActive}
                    onChange={handleFormChange}
                    className="h-4 w-4 rounded border-gray-300 text-orange-500 focus:ring-orange-500"
                  />
                  <label
                    htmlFor="isActive"
                    className="text-sm font-medium text-gray-700"
                  >
                    Active
                  </label>
                </div>
              </div>

              {/* Options */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <label className="text-sm font-medium text-gray-700">
                    Options
                  </label>
                  <button
                    type="button"
                    onClick={addOption}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-600 transition hover:bg-gray-50"
                  >
                    <Plus size={14} />
                    Add Option
                  </button>
                </div>

                {formData.options.map((opt, index) => (
                  <div
                    key={opt._id || index}
                    className="border border-gray-200 rounded-xl p-4 space-y-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-gray-400 uppercase tracking-wider">
                        Option {index + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeOption(index)}
                        disabled={formData.options.length === 1}
                        className={`rounded-lg p-1.5 transition ${
                          formData.options.length === 1
                            ? "text-gray-300 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                            : "text-gray-400 hover:bg-red-50 hover:text-red-600"
                        }`}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                          Option Name *
                        </label>
                        <input
                          type="text"
                          name={`options[${index}].name`}
                          value={opt.name}
                          onChange={(e) =>
                            handleOptionChange(index, "name", e.target.value)
                          }
                          placeholder="e.g. Regular, Large, Extra Cheese"
                          required
                          minLength={1}
                          maxLength={100}
                          className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                        />
                      </div>

                      <div className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          id={`isDefault-${index}`}
                          name={`options[${index}].isDefault`}
                          checked={opt.isDefault}
                          onChange={(e) =>
                            handleOptionChange(
                              index,
                              "isDefault",
                              e.target.checked
                            )
                          }
                          className="h-4 w-4 rounded border-gray-300 text-orange-500 focus:ring-orange-500"
                        />
                        <label
                          htmlFor={`isDefault-${index}`}
                          className="text-sm font-medium text-gray-700"
                        >
                          Default Option
                        </label>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                          Description
                        </label>
                        <input
                          type="text"
                          name={`options[${index}].description`}
                          value={opt.description}
                          onChange={(e) =>
                            handleOptionChange(
                              index,
                              "description",
                              e.target.value
                            )
                          }
                          placeholder="Optional description"
                          maxLength={500}
                          className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                        />
                      </div>

                      <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                          Additional Price (INR)
                        </label>
                        <input
                          type="number"
                          name={`options[${index}].additionalPrice`}
                          value={opt.additionalPrice}
                          onChange={(e) =>
                            handleOptionChange(
                              index,
                              "additionalPrice",
                              e.target.value
                            )
                          }
                          placeholder="0"
                          min={0}
                          step="0.01"
                          className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                        />
                      </div>

                      <div className="flex items-end gap-3">
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            id={`isAvailable-${index}`}
                            name={`options[${index}].isAvailable`}
                            checked={opt.isAvailable}
                            onChange={(e) =>
                              handleOptionChange(
                                index,
                                "isAvailable",
                                e.target.checked
                              )
                            }
                            className="h-4 w-4 rounded border-gray-300 text-orange-500 focus:ring-orange-500"
                          />
                          <label
                            htmlFor={`isAvailable-${index}`}
                            className="text-sm font-medium text-gray-700"
                          >
                            Available
                          </label>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}

                {formError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                  >
                    <AlertCircle size={18} className="mt-0.5 shrink-0" />
                    <p>{formError}</p>
                  </div>
                )}
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={handleClose}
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
                        : "Create Group"}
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

export default Customizations;
