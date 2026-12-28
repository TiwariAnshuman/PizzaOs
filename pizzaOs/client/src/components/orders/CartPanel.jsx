import { useState } from "react";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";

import { formatInr } from "../../utils/orderFormat";

const CartPanel = ({
  items,
  onIncrease,
  onDecrease,
  onRemove,
  onUpdateInstructions,
  onClear,
}) => {
  const [expandedKey, setExpandedKey] = useState(null);
  const [confirmingClear, setConfirmingClear] = useState(false);

  const totalQuantity = items.reduce(
    (sum, line) => sum + (Number(line.quantity) || 0),
    0
  );

  const toggleInstructions = (key) =>
    setExpandedKey((current) => (current === key ? null : key));

  const handleClear = () => {
    if (confirmingClear) {
      onClear();
      setConfirmingClear(false);
      return;
    }

    setConfirmingClear(true);
  };

  if (items.length === 0) {
    return (
      <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col items-center py-6 text-center">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 text-gray-500">
            <ShoppingBag size={26} />
          </div>
          <h2 className="text-lg font-semibold text-gray-900">Your cart is empty</h2>
          <p className="mt-2 max-w-xs text-sm leading-6 text-gray-500">
            Add items from the menu to build your order. Customizations and
            special instructions can be added per item.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-gray-900">Your cart</h2>
          <p className="mt-1 text-xs text-gray-500">
            {totalQuantity} {totalQuantity === 1 ? "item" : "items"}
            {confirmingClear ? " · please confirm" : ""}
          </p>
        </div>

        {confirmingClear ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmingClear(false)}
              className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-600 transition hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="rounded-lg bg-red-500 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-red-600"
            >
              Clear
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-gray-400 transition hover:bg-red-50 hover:text-red-600"
          >
            <Trash2 size={14} />
            Clear
          </button>
        )}
      </div>

      <div className="mt-4 space-y-3">
        {items.map((line) => {
          const isExpanded = expandedKey === line.key;
          const customizationTotal = line.customizations.reduce(
            (sum, customization) =>
              sum +
              customization.options.reduce(
                (optionSum, option) => optionSum + option.additionalPricePaise,
                0
              ),
            0
          );

          return (
            <article
              key={line.key}
              className={`rounded-xl border p-3 transition ${
                line.available
                  ? "border-gray-200 bg-white"
                  : "border-red-200 bg-red-50/40"
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-gray-100">
                  {line.imageUrl ? (
                    <img
                      src={line.imageUrl}
                      alt={line.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-gray-400">
                      <ShoppingBag size={20} />
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-gray-900">
                        {line.name}
                      </h3>
                      <p className="mt-0.5 text-xs text-gray-500">
                        Unit {formatInr(line.unitPricePaise)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onRemove(line.key)}
                      aria-label={`Remove ${line.name} from cart`}
                      className="rounded-lg p-1.5 text-gray-400 transition hover:bg-red-50 hover:text-red-600"
                    >
                      <X size={16} />
                    </button>
                  </div>

                  {line.customizations.length > 0 ? (
                    <div className="mt-2 space-y-1">
                      {line.customizations.map((customization) => {
                        const price = customization.options.reduce(
                          (sum, option) => sum + option.additionalPricePaise,
                          0
                        );

                        return (
                          <p
                            key={customization.groupId}
                            className="text-xs text-gray-600"
                          >
                            <span className="font-medium text-gray-800">
                              {customization.groupName}:
                            </span>{" "}
                            {customization.options
                              .map((option) => option.name)
                              .join(", ")}
                            {price > 0 && (
                              <span className="text-gray-500">
                                {" "}
                                (+{formatInr(price)})
                              </span>
                            )}
                          </p>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="mt-2 text-xs text-gray-400">No customizations</p>
                  )}

                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-gray-500">
                    <span>Base {formatInr(line.basePricePaise)}</span>
                    <span>
                      Customs +{formatInr(customizationTotal)}
                    </span>
                    <span>Unit {formatInr(line.unitPricePaise)}</span>
                  </div>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center rounded-lg border border-gray-200">
                  <button
                    type="button"
                    onClick={() => onDecrease(line.key)}
                    disabled={!line.available || line.quantity <= 1}
                    aria-label={`Decrease quantity of ${line.name}`}
                    className="px-2.5 py-1.5 text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Minus size={16} />
                  </button>

                  <span className="min-w-8 text-center text-sm font-semibold text-gray-900">
                    {line.quantity}
                  </span>

                  <button
                    type="button"
                    onClick={() => onIncrease(line.key)}
                    disabled={!line.available || line.quantity >= 99}
                    aria-label={`Increase quantity of ${line.name}`}
                    className="px-2.5 py-1.5 text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Plus size={16} />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleInstructions(line.key)}
                    className="rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-semibold text-gray-600 transition hover:bg-gray-50"
                  >
                    {line.specialInstructions ? "Edit note" : "Add note"}
                  </button>

                  <p className="text-sm font-bold text-gray-900">
                    {formatInr(line.itemTotalPaise)}
                  </p>
                </div>
              </div>

              {isExpanded && (
                <div className="mt-3">
                  <label
                    htmlFor={`instructions-${line.key}`}
                    className="mb-1 block text-xs font-medium text-gray-700"
                  >
                    Special instructions
                  </label>
                  <textarea
                    id={`instructions-${line.key}`}
                    value={line.specialInstructions}
                    onChange={(event) =>
                      onUpdateInstructions(line.key, event.target.value)
                    }
                    rows={2}
                    maxLength={500}
                    placeholder="Allergies, prep notes, or anything the kitchen should know"
                    className="w-full resize-y rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                  />
                </div>
              )}

              {!line.available && (
                <div className="mt-3 flex items-start justify-between gap-2 rounded-lg bg-white/70 p-2.5">
                  <p className="text-xs font-medium text-red-700">
                    {line.unavailableReason || "This item is unavailable."}
                  </p>
                  <button
                    type="button"
                    onClick={() => onRemove(line.key)}
                    className="shrink-0 text-xs font-semibold text-red-700 underline"
                  >
                    Remove
                  </button>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
};

export default CartPanel;