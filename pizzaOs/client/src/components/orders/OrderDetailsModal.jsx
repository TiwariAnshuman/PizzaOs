import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Loader2,
  MapPin,
  Mail,
  Phone,
  RefreshCw,
  User,
  X,
} from "lucide-react";

import orderService from "../../services/orderService";
import {
  ORDER_TYPE_LABELS,
  formatDateTime,
  formatElapsed,
  maskPhone,
} from "../../utils/orderFormat";
import OrderFinancialSummary from "./OrderFinancialSummary";
import OrderItemsList from "./OrderItemsList";
import OrderStatusUpdate from "./OrderStatusUpdate";
import OrderStatusTimeline from "./OrderStatusTimeline";
import StatusHistoryList from "./StatusHistoryList";

const OrderDetailsSkeleton = () => (
  <div className="space-y-5">
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <div className="space-y-3">
        <div className="h-24 animate-pulse rounded-xl bg-gray-100" />
        <div className="h-32 animate-pulse rounded-xl bg-gray-100" />
      </div>
      <div className="space-y-3">
        <div className="h-40 animate-pulse rounded-xl bg-gray-100" />
        <div className="h-48 animate-pulse rounded-xl bg-gray-100" />
      </div>
    </div>
    <div className="h-40 animate-pulse rounded-xl bg-gray-100" />
  </div>
);

const OrderDetailsModal = ({
  orderId,
  canUpdate,
  onClose,
  onSuccess,
  onListRefresh,
}) => {
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const fetchOrder = useCallback(
    async (silent = false) => {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      try {
        const fresh = await orderService.getOrderById(orderId);
        setOrder(fresh);
      } catch (err) {
        setError(
          err.response?.data?.message ||
            "Unable to load order details."
        );
      } finally {
        if (silent) {
          setRefreshing(false);
        } else {
          setLoading(false);
        }
      }
    },
    [orderId]
  );

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        fetchOrder(true);
      }
    }, 15000);

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        fetchOrder(true);
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [fetchOrder]);

  const handleSuccess = (updated) => {
    setOrder(updated);
    onSuccess(updated);
  };

  const handleResync = async () => {
    await fetchOrder(true);
    onListRefresh?.();
  };

  if (!orderId) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="order-details-title"
        className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-gray-100 px-6 py-5">
          <div className="min-w-0">
            <h2
              id="order-details-title"
              className="text-xl font-bold text-gray-900"
            >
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
                      ? `${ORDER_TYPE_LABELS[order.orderType] || order.orderType} · ${formatDateTime(
                          order.createdAt
                        )} · ${formatElapsed(order.createdAt)}`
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
                <RefreshCw
                  size={20}
                  className={refreshing ? "animate-spin" : ""}
                />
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
            <OrderDetailsSkeleton />
          ) : error ? (
            <div className="flex flex-col items-center py-10 text-center">
              <AlertCircle
                className="mb-3 text-red-400"
                size={36}
              />
              <p className="font-medium text-gray-900">
                Unable to load order details
              </p>
              <p className="mt-1 max-w-md text-sm text-gray-500">
                {error}
              </p>
              <div className="mt-5 flex gap-2">
                <button
                  type="button"
                  onClick={() => fetchOrder()}
                  className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
                >
                  Try again
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-orange-600"
                >
                  Close
                </button>
              </div>
            </div>
          ) : order ? (
            <div className="space-y-5">
              {refreshing && (
                <div className="flex items-center gap-2 rounded-lg bg-gray-50 px-4 py-3 text-sm text-gray-600">
                  <Loader2 size={16} className="animate-spin" />
                  Refreshing order details...
                </div>
              )}

              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <div className="space-y-5">
                  <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                    <h3 className="text-sm font-semibold text-gray-900">
                      Items
                    </h3>
                    <div className="mt-3">
                      <OrderItemsList items={order.orderItems} />
                    </div>
                  </section>

                  <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                    <h3 className="text-sm font-semibold text-gray-900">
                      Customer
                    </h3>

                    <div className="mt-3 space-y-2 text-sm">
                      <p className="flex items-center gap-2 text-gray-900">
                        <User size={16} className="shrink-0 text-gray-400" />
                        {order.customerName || "—"}
                      </p>

                      <p className="flex items-center gap-2 text-gray-600">
                        <Phone size={16} className="shrink-0 text-gray-400" />
                        {maskPhone(order.customerPhone)}
                      </p>

                      {order.customerEmail && (
                        <p className="flex items-center gap-2 text-gray-600">
                          <Mail size={16} className="shrink-0 text-gray-400" />
                          {order.customerEmail}
                        </p>
                      )}

                      {order.orderType === "DELIVERY" &&
                        order.deliveryAddress && (
                          <p className="flex items-start gap-2 text-gray-600">
                            <MapPin
                              size={16}
                              className="mt-0.5 shrink-0 text-gray-400"
                            />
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
                  <OrderFinancialSummary order={order} />

                  <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                    <h3 className="text-sm font-semibold text-gray-900">
                      Update status
                    </h3>

                    <div className="mt-3">
                      <OrderStatusUpdate
                        key={`${order._id}:${order.orderStatus}`}
                        order={order}
                        canUpdate={canUpdate}
                        onDone={handleSuccess}
                        onResync={handleResync}
                      />
                    </div>
                  </section>
                </div>
              </div>

              <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                <h3 className="text-sm font-semibold text-gray-900">
                  Progress
                </h3>
                <div className="mt-3">
                  <OrderStatusTimeline
                    statusHistory={order.statusHistory}
                    currentStatus={order.orderStatus}
                  />
                </div>
              </section>

              <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                <h3 className="text-sm font-semibold text-gray-900">
                  Status history
                </h3>
                <div className="mt-3">
                  <StatusHistoryList history={order.statusHistory} />
                </div>
              </section>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};

export default OrderDetailsModal;