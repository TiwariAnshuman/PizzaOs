import {
  Clock,
  Hash,
  Loader2,
  Package,
  UtensilsCrossed,
} from "lucide-react";

import {
  ORDER_STATUS_STYLES,
  ORDER_TYPE_LABELS,
  ORDER_TYPE_STYLES,
  formatElapsed,
  formatTime,
  summarizeItems,
} from "../../utils/orderFormat";
import OrderStatusBadge from "../orders/OrderStatusBadge";

const KitchenOrderCard = ({ order, canUpdate, isUpdating, onSelect, onStatusUpdate, onCancel }) => {
  if (!order) return null;

  const statusStyle = ORDER_STATUS_STYLES[order.orderStatus] || ORDER_STATUS_STYLES.UNKNOWN;
  const typeStyle = ORDER_TYPE_STYLES[order.orderType] || ORDER_TYPE_STYLES.UNKNOWN;
  const { lineCount, totalQty, label: itemLabel } = summarizeItems(order.orderItems);

  return (
    <button
      type="button"
      onClick={() => onSelect(order)}
      className={`flex w-full flex-col rounded-2xl border-2 bg-white p-4 text-left shadow-sm transition hover:shadow-md focus:outline-none focus:ring-2 focus:ring-orange-400 ${statusStyle.classes.includes("amber") ? "border-amber-300" : statusStyle.classes.includes("blue") ? "border-blue-300" : statusStyle.classes.includes("indigo") ? "border-indigo-300" : statusStyle.classes.includes("emerald") ? "border-emerald-300" : "border-gray-200"}`}
    >
      {/* Header: Order number + type + status */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-2xl font-black tracking-tight text-gray-900">
            {order.orderNumber}
          </span>
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ${typeStyle}`}
          >
            {ORDER_TYPE_LABELS[order.orderType] || order.orderType}
          </span>
        </div>
        <OrderStatusBadge status={order.orderStatus} size="md" />
      </div>

      {/* Time info */}
      <div className="mt-2 flex items-center gap-3 text-xs text-gray-500">
        <span className="flex items-center gap-1">
          <Clock size={13} />
          {formatTime(order.createdAt)}
        </span>
        <span className="font-medium text-orange-600">
          {formatElapsed(order.createdAt)}
        </span>
      </div>

      {/* Items summary */}
      <div className="mt-3 flex items-center gap-1.5 text-xs font-medium text-gray-600">
        <Package size={13} />
        {itemLabel}
      </div>

      {/* Items list */}
      <ul className="mt-2 space-y-1.5">
        {(order.orderItems || []).map((item, idx) => (
          <li key={idx} className="text-sm">
            <div className="flex items-start gap-2">
              <span className="shrink-0 rounded bg-gray-100 px-1.5 py-0.5 text-xs font-bold text-gray-700">
                {item.quantity}×
              </span>
              <span className="font-medium text-gray-900">{item.itemName}</span>
            </div>
            {Array.isArray(item.selectedCustomizations) &&
              item.selectedCustomizations.length > 0 && (
                <p className="ml-8 mt-0.5 text-xs text-gray-500">
                  {item.selectedCustomizations
                    .map((c) => c.optionName)
                    .join(", ")}
                </p>
              )}
            {item.specialInstructions && (
              <p className="ml-8 mt-0.5 text-xs font-medium text-amber-700">
                ⚠ {item.specialInstructions}
              </p>
            )}
          </li>
        ))}
      </ul>

      {/* Order-level special instructions */}
      {order.specialInstructions && (
        <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
          ⚠ {order.specialInstructions}
        </div>
      )}

      {/* Customer name */}
      {order.customerName && (
        <p className="mt-2 text-xs text-gray-400">
          {order.customerName}
        </p>
      )}

      {/* Action buttons (admin/kitchen only) */}
      {canUpdate && (
        <div className="mt-3 flex flex-wrap gap-2 border-t border-gray-100 pt-3">
          {order.orderStatus === "PENDING" && (
            <>
              <button
                type="button"
                disabled={isUpdating}
                onClick={(e) => {
                  e.stopPropagation();
                  onStatusUpdate(order._id, "CONFIRMED");
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
              >
                {isUpdating ? <Loader2 size={13} className="animate-spin" /> : null}
                Confirm
              </button>
              <button
                type="button"
                disabled={isUpdating}
                onClick={(e) => {
                  e.stopPropagation();
                  onCancel(order);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
              >
                Cancel
              </button>
            </>
          )}
          {order.orderStatus === "CONFIRMED" && (
            <>
              <button
                type="button"
                disabled={isUpdating}
                onClick={(e) => {
                  e.stopPropagation();
                  onStatusUpdate(order._id, "PREPARING");
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
              >
                {isUpdating ? <Loader2 size={13} className="animate-spin" /> : null}
                Start Prep
              </button>
              <button
                type="button"
                disabled={isUpdating}
                onClick={(e) => {
                  e.stopPropagation();
                  onCancel(order);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
              >
                Cancel
              </button>
            </>
          )}
          {order.orderStatus === "PREPARING" && (
            <button
              type="button"
              disabled={isUpdating}
              onClick={(e) => {
                e.stopPropagation();
                onStatusUpdate(order._id, "READY");
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
            >
              {isUpdating ? <Loader2 size={13} className="animate-spin" /> : null}
              Mark Ready
            </button>
          )}
        </div>
      )}
    </button>
  );
};

export default KitchenOrderCard;