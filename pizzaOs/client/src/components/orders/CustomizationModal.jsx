import { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, Image as ImageIcon, Loader2, RefreshCw, X } from "lucide-react";

import menuItemService from "../../services/menuItemService";
import { rupeesToPaise } from "../../utils/orderPricing";
import { formatInr } from "../../utils/orderFormat";
import { useCustomizationSelection } from "../../hooks/useCustomizationSelection";
import CustomizationGroup from "./CustomizationGroup";

const CustomizationModal = ({ item, onClose, onAdd }) => {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [specialInstructions, setSpecialInstructions] = useState("");
  const requestRef = useRef(0);

  const selection = useCustomizationSelection(groups);

  const fetchGroups = useCallback(async () => {
    const requestId = ++requestRef.current;
    setLoading(true);
    setError("");

    try {
      const response = await menuItemService.getCustomizationGroups(item._id);
      if (requestRef.current !== requestId) return;
      setGroups(response.groups || []);
    } catch (err) {
      if (requestRef.current !== requestId) return;
      setError(
        err.response?.data?.message ||
          "Unable to load customization options. Please try again."
      );
    } finally {
      if (requestRef.current === requestId) setLoading(false);
    }
  }, [item._id]);

  useEffect(() => {
    fetchGroups();
  }, [fetchGroups]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const available = item.isAvailable !== false && item.isActive !== false;

  const previewCustomizations = selection.buildSelections();
  const previewCustomizationPricePaise = previewCustomizations.reduce(
    (sum, customization) =>
      sum +
      customization.options.reduce(
        (optionSum, option) =>
          optionSum + rupeesToPaise(option.additionalPrice ?? 0),
        0
      ),
    0
  );
  const previewUnitPricePaise =
    rupeesToPaise(item.price ?? 0) + previewCustomizationPricePaise;

  const handleAdd = () => {
    if (loading || error || !available) return;

    if (!selection.isValid) {
      selection.setShowErrors(true);
      return;
    }

    onAdd({
      customizations: previewCustomizations,
      specialInstructions: specialInstructions.trim(),
    });
    onClose();
  };

  const handleRetry = () => {
    selection.reset();
    fetchGroups();
  };

  const maxReachedFor = (group) => {
    if (group.selectionType !== "multiple") return false;
    const selected = selection.selections[String(group._id)] || [];
    return selected.length >= Math.max(1, Number(group.maxSelections) || 1);
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-black/50 sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="customization-modal-title"
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl"
      >
        <header className="flex items-start gap-3 border-b border-gray-100 px-4 py-4 sm:px-5">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-gray-100">
            {item.imageUrl ? (
              <img
                src={item.imageUrl}
                alt={item.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <ImageIcon size={24} className="text-gray-400" />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <h2
              id="customization-modal-title"
              className="text-lg font-bold text-gray-900"
            >
              {item.name}
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              {formatInr(rupeesToPaise(item.price))} base
              {previewCustomizations.length > 0
                ? ` · ${formatInr(previewUnitPricePaise)} total`
                : ""}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close customization dialog"
            className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
          >
            <X size={20} />
          </button>
        </header>

        <div className="overflow-y-auto px-4 py-4 sm:px-5">
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, index) => (
                <div
                  key={index}
                  className="h-32 animate-pulse rounded-xl bg-gray-100"
                />
              ))}
            </div>
          ) : error ? (
            <div className="flex flex-col items-center py-10 text-center">
              <AlertCircle className="mb-3 text-red-400" size={34} />
              <p className="font-medium text-gray-900">
                Unable to load customization options
              </p>
              <p className="mt-1 max-w-md text-sm text-gray-500">{error}</p>
              <button
                type="button"
                onClick={handleRetry}
                className="mt-5 inline-flex items-center gap-2 rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
              >
                <RefreshCw size={16} />
                Try again
              </button>
            </div>
          ) : groups.length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-200 px-6 py-12 text-center">
              <p className="text-sm font-medium text-gray-900">
                No customization options
              </p>
              <p className="mt-1 text-sm text-gray-500">
                This item can be added without customizations.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {selection.groups.map((group) => {
                const selectedIds = selection.selections[String(group._id)] || [];

                return (
                  <CustomizationGroup
                    key={group._id}
                    group={group}
                    selectedIds={selectedIds}
                    onToggle={(optionId) => selection.toggleOption(group, optionId)}
                    error={selection.errors[String(group._id)]}
                    showErrors={selection.showErrors}
                    maxReached={maxReachedFor(group)}
                  />
                );
              })}
            </div>
          )}
        </div>

        <footer className="border-t border-gray-100 bg-gray-50 px-4 py-4 sm:px-5">
          <label
            htmlFor="customization-instructions"
            className="mb-2 block text-sm font-medium text-gray-700"
          >
            Special instructions (optional)
          </label>
          <textarea
            id="customization-instructions"
            value={specialInstructions}
            onChange={(event) => setSpecialInstructions(event.target.value)}
            rows={2}
            maxLength={500}
            placeholder="Allergies, prep notes, or anything the kitchen should know"
            className="w-full resize-y rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
          />

          {selection.showErrors && !selection.isValid && (
            <div
              role="alert"
              className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
            >
              Please complete the required customization selections before adding
              this item.
            </div>
          )}

          <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={handleAdd}
              disabled={loading || Boolean(error) || !available}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Loading...
                </>
              ) : (
                <>
                  Add to cart · {formatInr(previewUnitPricePaise)}
                </>
              )}
            </button>
          </div>

          {!available && (
            <p className="mt-3 text-center text-xs font-medium text-amber-700">
              This item is currently unavailable and cannot be added.
            </p>
          )}
        </footer>
      </div>
    </div>
  );
};

export default CustomizationModal;