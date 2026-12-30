import { useCallback, useEffect, useState } from "react";
import { AlertCircle, Loader2, RefreshCw, X } from "lucide-react";

import kitchenService from "../../services/kitchenService";
import {
  ORDER_TYPE_LABELS,
  formatDateTime,
  formatElapsed,
  maskPhone,
} from "../../utils/orderFormat";
import OrderItemsList from "../orders/OrderItemsList";
import OrderStatusBadge from "../orders/OrderStatusBadge";
import StatusHistoryList from "../orders/StatusHistoryList";

const KitchenOrderDetailsModal = ({ orderId, canUpdate, isUpdating, onClose, onStatusUpdate, onCancel, onListRefresh }) => {
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const fetchOrder = useCallback(
    async (silent = false) => {
      if (silent) setRefreshing(true);
      else setLoading(true);
      setError("");
      try {
        const fresh = await kitchenService.getKitchenOrderById(orderId);
        setOrder(fresh);
      } catch (err) {
        setError(
          err.response?.data?.message || "Unable to load order details."
        );
      } finally {
        if (silent) setRefreshing(false);
        else setLoading(false);
      }
    },
    [orderId]
  );

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

const handleAction = async (newStatus, cancellationReason) => {
  await onStatusUpdate(orderId, newStatus, cancellationReason);
  fetchOrder(true);
};

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-gray-100 px-6 py-5">
          <div className="min-w-0">
            <h2 className="text-xl font-bold text-gray-900">
              {loading
                ? "Loading order..."
                : order
                  ? `Order ${order.orderNumber}`
                  : "Order details"}
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              {loading
                ? "Fetching the latest details..."
                : order
                  ? `${ORDER_TYPE_LABELS[order.orderType] || order.orderType} · ${formatDateTime(order.createdAt)} · ${formatElapsed(order.createdAt)}`
                  : "Please wait"}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {order && !loading && (
              <button
                type="button"
                onClick={() => fetchOrder(true)}
                disabled={refreshing}
                aria-label="Refresh order details"
                className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50"
              >
                <RefreshCw size={20} className={refreshing ? "animate-spin" : ""} />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close order details"
              className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
            >
              <X size={21} />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto px-6 py-5">
          {loading ? (
            <div className="space-y-5">
              <div className="h-24 animate-pulse rounded-xl bg-gray-100" />
              <div className="h-32 animate-pulse rounded-xl bg-gray-100" />
            </div>
          ) : error ? (
            <div className="flex flex-col items-center py-10 text-center">
              <AlertCircle className="mb-3 text-red-400" size={36} />
              <p className="font-medium text-gray-900">Unable to load order details</p>
              <p className="mt-1 max-w-md text-sm text-gray-500">{error}</p>
              <button
                type="button"
                onClick={() => fetchOrder()}
                className="mt-5 rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
              >
                Try again
              </button>
            </div>
          ) : order ? (
            <div className="space-y-5">
              {refreshing && (
                <div className="flex items-center gap-2 rounded-lg bg-gray-50 px-4 py-3 text-sm text-gray-600">
                  <Loader2 size={16} className="animate-spin" />
                  Refreshing order details...
                </div>
              )}

              <div className="flex items-center gap-3">
                <OrderStatusBadge status={order.orderStatus} size="md" />
                <span className="text-sm text-gray-500">
                  {ORDER_TYPE_LABELS[order.orderType] || order.orderType}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <div className="space-y-5">
                  <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                    <h3 className="text-sm font-semibold text-gray-900">Items</h3>
                    <div className="mt-3">
                      <OrderItemsList items={order.orderItems} />
                    </div>
                  </section>

                  <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                    <h3 className="text-sm font-semibold text-gray-900">Customer</h3>
                    <div className="mt-3 space-y-2 text-sm">
                      <p className="flex items-center gap-2 text-gray-900">
                        <span className="text-gray-400">Name:</span>
                        {order.customerName || "—"}
                      </p>
                      <p className="flex items-center gap-2 text-gray-600">
                        <span className="text-gray-400">Phone:</span>
                        {maskPhone(order.customerPhone)}
                      </p>
                      {order.customerEmail && (
                        <p className="flex items-center gap-2 text-gray-600">
                          <span className="text-gray-400">Email:</span>
                          {order.customerEmail}
                        </p>
                      )}
                      {order.orderType === "DELIVERY" && order.deliveryAddress && (
                        <p className="flex items-start gap-2 text-gray-600">
                          <span className="text-gray-400">Address:</span>
                          <span>{order.deliveryAddress}</span>
                        </p>
                      )}
                      {order.createdBy?.name ? (
                        <p className="text-xs text-gray-500">
                          Created by {order.createdBy.name}
                        </p>
                      ) : (
                        <p className="text-xs text-gray-500">
                          Placed via customer portal
                        </p>
                      )}
                    </div>
                  </section>
                </div>

                <div className="space-y-5">
                  {order.specialInstructions && (
                    <section className="rounded-xl border border-amber-200 bg-amber-50 p-4 shadow-sm">
                      <h3 className="text-sm font-semibold text-amber-900">
                        Order Instructions
                      </h3>
                      <p className="mt-2 text-sm text-amber-800">
                        {order.specialInstructions}
                      </p>
                    </section>
                  )}

                  {canUpdate && (
                    <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                      <h3 className="text-sm font-semibold text-gray-900">
                        Kitchen Actions
                      </h3>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {order.orderStatus === "PENDING" && (
                          <>
                            <button
                              type="button"
                              disabled={isUpdating}
                              onClick={() => handleAction("CONFIRMED")}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
                            >
                              {isUpdating ? <Loader2 size={15} className="animate-spin" /> : null}
                              Confirm
                            </button>
                            <button
                              type="button"
                              disabled={isUpdating}
                              onClick={() => onCancel(order)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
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
                              onClick={() => handleAction("PREPARING")}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
                            >
                              {isUpdating ? <Loader2 size={15} className="animate-spin" /> : null}
                              Start Prep
                            </button>
                            <button
                              type="button"
                              disabled={isUpdating}
                              onClick={() => onCancel(order)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                            >
                              Cancel
                            </button>
                          </>
                        )}
                        {order.orderStatus === "PREPARING" && (
                          <button
                            type="button"
                            disabled={isUpdating}
                            onClick={() => handleAction("READY")}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                          >
                            {isUpdating ? <Loader2 size={15} className="animate-spin" /> : null}
                            Mark Ready
                          </button>
                        )}
                        {order.orderStatus === "READY" && (
                          <p className="text-sm text-gray-500">
                            Order is ready. No kitchen actions available.
                          </p>
                        )}
                      </div>
                    </section>
                  )}

                  <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                    <h3 className="text-sm font-semibold text-gray-900">Progress</h3>
                    <div className="mt-3">
                      <StatusHistoryList history={order.statusHistory} />
                    </div>
                  </section>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};

export default KitchenOrderDetailsModal;