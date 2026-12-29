import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, AlertCircle, RefreshCw } from "lucide-react";

import { useCustomizationSelection } from "../../hooks/useCustomizationSelection";
import customerMenuService from "../services/customerMenuService";
import AddToCartButton from "../components/AddToCartButton";

const FOOD_TYPE_LABELS = {
  VEG: "Vegetarian",
  NON_VEG: "Non-vegetarian",
  EGG: "Contains egg",
};

const formatPrice = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

const ProductDetailsPage = () => {
  const { itemId } = useParams();
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const requestRef = useRef(0);

  const loadItem = useCallback(async () => {
    const requestId = ++requestRef.current;
    setLoading(true);
    setError("");

    try {
      const data = await customerMenuService.getMenuItem(itemId);
      if (requestId !== requestRef.current) return;
      setItem(data.item || null);
    } catch (err) {
      if (requestId !== requestRef.current) return;
      setError(
        err.response?.data?.message ||
          "Unable to load this product. Please try again."
      );
      setItem(null);
    } finally {
      if (requestId === requestRef.current) setLoading(false);
    }
  }, [itemId]);

  useEffect(() => {
    loadItem();
    return () => {
      requestRef.current += 1;
    };
  }, [loadItem, reloadKey]);

  const groups = item?.customizationGroups || [];
  const customization = useCustomizationSelection(groups);

  const selectedOptionPrice = customization.buildSelections().reduce(
    (sum, selection) =>
      sum +
      (selection.options || []).reduce(
        (optionSum, option) => optionSum + (Number(option.additionalPrice) || 0),
        0
      ),
    0
  );

  const unitPrice = (Number(item?.price) || 0) + selectedOptionPrice;
  const totalPrice = unitPrice * Math.max(1, quantity);

  const decreaseQuantity = () =>
    setQuantity((current) => Math.max(1, current - 1));
  const increaseQuantity = () =>
    setQuantity((current) => Math.min(99, current + 1));

  const canProceed =
    item?.isAvailable !== false && customization.isValid && quantity >= 1;

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:py-12">
        <div className="h-8 w-40 animate-pulse rounded-lg bg-[#F6E4D3]" />
        <div className="mt-6 grid gap-8 lg:grid-cols-2">
          <div className="h-80 animate-pulse rounded-2xl bg-white" />
          <div className="space-y-4">
            <div className="h-8 w-2/3 animate-pulse rounded-lg bg-[#F6E4D3]" />
            <div className="h-4 w-full animate-pulse rounded bg-[#F6E4D3]" />
            <div className="h-4 w-3/4 animate-pulse rounded bg-[#F6E4D3]" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !item) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <AlertCircle className="mx-auto text-red-500" size={40} />
        <h1 className="mt-4 text-2xl font-extrabold text-[#1F1B16]">
          Product not found
        </h1>
        <p className="mt-2 text-sm text-[#6B5B4E]">
          {error || "This item is no longer available."}
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            to="/order/menu"
            className="rounded-xl bg-[#B91C1C] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#991B1B]"
          >
            Back to menu
          </Link>
          <button
            type="button"
            onClick={() => setReloadKey((value) => value + 1)}
            className="rounded-xl border border-[#EAD9C6] bg-white px-5 py-3 text-sm font-semibold text-[#1F1B16] transition hover:border-[#B91C1C] hover:text-[#B91C1C]"
          >
            <RefreshCw size={16} className="inline" /> Try again
          </button>
        </div>
      </div>
    );
  }

  const categoryName =
    typeof item.categoryId === "string"
      ? item.categoryId
      : item.categoryId?.name || "";

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
      <Link
        to="/order/menu"
        className="inline-flex items-center gap-2 text-sm font-semibold text-[#B91C1C] hover:underline"
      >
        <ArrowLeft size={17} />
        Back to menu
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-2">
        <div className="flex h-72 items-center justify-center rounded-2xl bg-[#F6E4D3] sm:h-96">
          {item.imageUrl ? (
            <img
              src={item.imageUrl}
              alt={item.name}
              className="h-full w-full rounded-2xl object-cover"
            />
          ) : (
            <span className="text-7xl" aria-hidden="true">
              🍕
            </span>
          )}
        </div>

        <div className="flex flex-col">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                item.foodType === "NON_VEG"
                  ? "bg-red-50 text-red-700"
                  : item.foodType === "EGG"
                    ? "bg-amber-50 text-amber-800"
                    : "bg-emerald-50 text-emerald-700"
              }`}
            >
              {FOOD_TYPE_LABELS[item.foodType] || item.foodType}
            </span>
            {categoryName && (
              <span className="rounded-full bg-[#FDE8E4] px-2.5 py-1 text-[11px] font-bold text-[#B91C1C]">
                {categoryName}
              </span>
            )}
            {item.isAvailable === false && (
              <span className="rounded-full bg-gray-100 px-2.5 py-1 text-[11px] font-bold text-gray-600">
                Unavailable
              </span>
            )}
          </div>

          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[#1F1B16] sm:text-4xl">
            {item.name}
          </h1>
          <p className="mt-3 text-base leading-7 text-[#4B4038]">
            {item.description || "PizzaOS favourite."}
          </p>

          {item.preparationTime && (
            <p className="mt-2 text-sm text-[#6B5B4E]">
              Preparation time: {item.preparationTime} minutes
            </p>
          )}

          {groups.length > 0 && (
            <div className="mt-6 space-y-5">
              {groups
                .filter((group) => group.isActive !== false)
                .map((group) => {
                  const groupId = String(group._id);
                  const selected = customization.selections[groupId] || [];
                  const max = Math.max(1, Number(group.maxSelections) || 1);

                  return (
                    <div key={groupId}>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-[#1F1B16]">
                          {group.name}
                        </h3>
                        <span className="text-xs text-[#8A7A6C]">
                          {group.isRequired
                            ? "Required"
                            : "Optional"}
                          {max > 1 ? ` · up to ${max}` : ""}
                        </span>
                      </div>
                      {group.description && (
                        <p className="mt-1 text-xs text-[#6B5B4E]">
                          {group.description}
                        </p>
                      )}
                      {customization.errors[groupId] &&
                        customization.showErrors && (
                          <p className="mt-1 text-xs font-semibold text-red-600">
                            {customization.errors[groupId]}
                          </p>
                        )}
                      <div className="mt-3 grid gap-2 sm:grid-cols-2">
                        {(group.options || []).map((option) => {
                          const optionId = String(option._id);
                          const isSelected = selected.includes(optionId);
                          const disabled =
                            option.isAvailable === false ||
                            (!isSelected && selected.length >= max);

                          return (
                            <button
                              key={optionId}
                              type="button"
                              disabled={disabled}
                              onClick={() => {
                                customization.toggleOption(group, optionId);
                                customization.setShowErrors(true);
                              }}
                              aria-pressed={isSelected}
                              className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left text-sm transition ${
                                isSelected
                                  ? "border-[#B91C1C] bg-[#FDE8E4] text-[#7F1D1D]"
                                  : "border-[#EAD9C6] bg-white text-[#1F1B16] hover:border-[#B91C1C]"
                              } ${
                                disabled
                                  ? "cursor-not-allowed opacity-40"
                                  : ""
                              }`}
                            >
                              <span className="font-semibold">
                                {option.name}
                              </span>
                              <span className="text-xs font-bold text-[#B91C1C]">
                                {Number(option.additionalPrice) > 0
                                  ? `+ ${formatPrice(option.additionalPrice)}`
                                  : "Included"}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
            </div>
          )}

          <div className="mt-8 flex items-center gap-3">
            <button
              type="button"
              onClick={decreaseQuantity}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#EAD9C6] bg-white text-lg font-bold text-[#1F1B16] transition hover:border-[#B91C1C] hover:text-[#B91C1C]"
              aria-label="Decrease quantity"
            >
              −
            </button>
            <span className="min-w-8 text-center text-lg font-bold text-[#1F1B16]">
              {quantity}
            </span>
            <button
              type="button"
              onClick={increaseQuantity}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#EAD9C6] bg-white text-lg font-bold text-[#1F1B16] transition hover:border-[#B91C1C] hover:text-[#B91C1C]"
              aria-label="Increase quantity"
            >
              +
            </button>
          </div>

          <div className="mt-6 rounded-2xl border border-[#EAD9C6] bg-white p-4">
            <div className="flex items-center justify-between text-sm text-[#4B4038]">
              <span>Unit price</span>
              <span className="font-semibold">{formatPrice(unitPrice)}</span>
            </div>
            <div className="mt-2 flex items-center justify-between text-lg font-extrabold text-[#1F1B16]">
              <span>Total</span>
              <span className="text-[#B91C1C]">{formatPrice(totalPrice)}</span>
            </div>
            <p className="mt-2 text-xs text-[#8A7A6C]">
              Final price is confirmed by the restaurant when you order.
            </p>
          </div>

<div className="mt-6">
            <AddToCartButton
              product={item}
              selections={customization.buildSelections()}
              quantity={quantity}
              disabled={!canProceed}
            />
            {!customization.isValid && customization.showErrors && (
              <p className="mt-2 text-xs font-semibold text-red-600">
                Please complete the required selections above.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductDetailsPage;