import { Loader2 } from "lucide-react";

import { formatInr } from "../../utils/orderFormat";

const OrderSummary = ({
  subtotalPaise,
  discountInput,
  discountPaise,
  discountError,
  orderType,
  onDiscountChange,
  submitting,
}) => {
  const displayDiscount = discountError
    ? Math.min(Math.max(discountPaise, 0), subtotalPaise)
    : Math.max(discountPaise, 0);
  const estimatedTotal = subtotalPaise - displayDiscount;

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-bold text-gray-900">Order summary</h2>
        {submitting && (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500">
            <Loader2 size={14} className="animate-spin" />
            Submitting
          </span>
        )}
      </div>

      <div className="mt-3">
        <label
          htmlFor="discount-input"
          className="mb-1.5 block text-sm font-medium text-gray-700"
        >
          Discount (optional)
        </label>
        <div className="relative">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium text-gray-500">
            ₹
          </span>
          <input
            id="discount-input"
            type="text"
            inputMode="decimal"
            value={discountInput}
            onChange={(event) => onDiscountChange(event.target.value)}
            placeholder="0"
            aria-invalid={Boolean(discountError)}
            aria-describedby={discountError ? "discount-error" : undefined}
            className={`w-full rounded-lg border bg-white py-2.5 pl-7 pr-3 text-sm outline-none transition focus:ring-2 ${
              discountError
                ? "border-red-300 focus:border-red-400 focus:ring-red-100"
                : "border-gray-200 focus:border-orange-500 focus:ring-orange-100"
            }`}
          />
        </div>
        {discountError ? (
          <p id="discount-error" className="mt-1.5 text-xs font-medium text-red-600">
            {discountError}
          </p>
        ) : (
          <p className="mt-1.5 text-xs text-gray-400">
            Flat amount off the subtotal. The backend validates the final price.
          </p>
        )}
      </div>

      <div className="mt-4 space-y-2.5 border-t border-gray-100 pt-4 text-sm">
        <div className="flex items-center justify-between gap-3">
          <span className="text-gray-500">Subtotal</span>
          <span className="font-medium text-gray-900">
            {formatInr(subtotalPaise)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-gray-500">Discount</span>
          <span
            className={`font-medium ${
              displayDiscount > 0 ? "text-emerald-700" : "text-gray-900"
            }`}
          >
            {displayDiscount > 0 ? `- ${formatInr(displayDiscount)}` : "—"}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-gray-500">Tax</span>
          <span className="text-xs font-medium text-gray-400">
            Calculated by restaurant
          </span>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-gray-500">Delivery charge</span>
          <span className="text-xs font-medium text-gray-400">
            {orderType === "DELIVERY"
              ? "Calculated by restaurant"
              : "Not applicable"}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-gray-100 pt-3">
          <span className="text-sm font-semibold text-gray-900">
            Estimated total
          </span>
          <span className="text-lg font-bold text-gray-900">
            {formatInr(estimatedTotal)}
          </span>
        </div>
      </div>

      <p className="mt-3 text-xs leading-5 text-gray-400">
        Tax and delivery charges, if any, are applied by the restaurant.
        The final total is confirmed by the server after submission.
      </p>
    </section>
  );
};

export default OrderSummary;