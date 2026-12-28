import { CheckCircle2, ShoppingBag } from "lucide-react";

import {
  ORDER_STATUS_LABELS,
  formatDateTime,
  formatInr,
} from "../../utils/orderFormat";

const OrderSuccess = ({ order, onViewOrder, onStartNew }) => {
  const itemCount = (order.orderItems || []).reduce(
    (sum, item) => sum + (Number(item.quantity) || 0),
    0
  );

  return (
    <div className="mx-auto max-w-3xl">
      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="bg-emerald-50 px-6 py-8 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500 text-white shadow-sm">
            <CheckCircle2 size={34} />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-gray-900">
            Order created successfully
          </h1>
          <p className="mt-2 text-sm text-gray-600">
            Order <span className="font-semibold">{order.orderNumber}</span> ·{" "}
            {order.orderItems?.length || 0} line
            {order.orderItems?.length === 1 ? "" : "s"} · {itemCount} item
            {itemCount === 1 ? "" : "s"}
          </p>
        </div>

        <div className="px-6 py-6">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                Final total
              </p>
              <p className="text-3xl font-bold text-gray-900">
                {formatInr(order.totalAmount)}
              </p>
            </div>
            <p className="text-sm text-gray-500">
              Status:{" "}
              <span className="font-semibold text-gray-700">
                {ORDER_STATUS_LABELS[order.orderStatus] || order.orderStatus}
              </span>
              <br />
              {formatDateTime(order.createdAt)}
            </p>
          </div>

          <div className="mt-6 rounded-xl border border-gray-200 p-4">
            <h2 className="text-sm font-semibold text-gray-900">Items</h2>
            <div className="mt-3 space-y-3">
              {(order.orderItems || []).map((item) => (
                <div
                  key={item._id || `${item.itemName}-${item.quantity}`}
                  className="flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-900">
                      {item.itemName} × {item.quantity}
                    </p>
                    {item.selectedCustomizations?.length > 0 && (
                      <p className="mt-1 text-xs text-gray-500">
                        {item.selectedCustomizations
                          .map((customization) => customization.optionName)
                          .join(", ")}
                      </p>
                    )}
                    {item.specialInstructions && (
                      <p className="mt-1 text-xs italic text-gray-500">
                        “{item.specialInstructions}”
                      </p>
                    )}
                  </div>
                  <p className="shrink-0 text-sm font-semibold text-gray-900">
                    {formatInr(item.itemTotal)}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 space-y-2 border-t border-gray-100 pt-4 text-sm">
            <div className="flex items-center justify-between gap-3">
              <span className="text-gray-500">Subtotal</span>
              <span className="font-medium text-gray-900">
                {formatInr(order.subtotal)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-gray-500">Discount</span>
              <span className="font-medium text-emerald-700">
                {order.discountAmount > 0
                  ? `- ${formatInr(order.discountAmount)}`
                  : "—"}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-gray-500">Tax</span>
              <span className="font-medium text-gray-900">
                {formatInr(order.taxAmount)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-gray-500">Delivery charge</span>
              <span className="font-medium text-gray-900">
                {formatInr(order.deliveryCharge)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-gray-100 pt-3">
              <span className="text-sm font-semibold text-gray-900">Total</span>
              <span className="text-lg font-bold text-gray-900">
                {formatInr(order.totalAmount)}
              </span>
            </div>
          </div>

          {order.customerName || order.customerPhone || order.deliveryAddress ? (
            <div className="mt-4 rounded-xl bg-gray-50 p-4 text-sm">
              <h2 className="text-sm font-semibold text-gray-900">
                Customer details
              </h2>
              <div className="mt-2 space-y-1 text-gray-600">
                {order.customerName && <p>{order.customerName}</p>}
                {order.customerPhone && <p>{order.customerPhone}</p>}
                {order.deliveryAddress && <p>{order.deliveryAddress}</p>}
              </div>
            </div>
          ) : null}

          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onStartNew}
              className="rounded-lg border border-gray-200 bg-white px-5 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
            >
              Start another order
            </button>
            <button
              type="button"
              onClick={() => onViewOrder(order)}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600"
            >
              <ShoppingBag size={16} />
              View order
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};

export default OrderSuccess;