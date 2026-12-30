import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Clock,
  Loader2,
  RefreshCw,
  Search,
  UtensilsCrossed,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import { getAccessToken } from "../../services/api";
import kitchenService from "../../services/kitchenService";
import {
  connectKitchenSocket,
  disconnectKitchenSocket,
  isKitchenSocketConnected,
  onKitchenEvent,
  offKitchenEvent,
} from "../../services/kitchenSocketService";
import {
  ORDER_STATUS_LABELS,
  ORDER_TYPE_LABELS,
  formatElapsed,
  formatTime,
} from "../../utils/orderFormat";
import KitchenCancelModal from "../../components/kitchen/KitchenCancelModal";
import KitchenOrderCard from "../../components/kitchen/KitchenOrderCard";
import KitchenOrderDetailsModal from "../../components/kitchen/KitchenOrderDetailsModal";
import Toast from "../../components/common/Toast";

const POLL_INTERVAL = 15000;

const STATUS_FILTERS = [
  { value: "", label: "All Active" },
  { value: "PENDING", label: "New" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "PREPARING", label: "Preparing" },
  { value: "READY", label: "Ready" },
];

const TYPE_FILTERS = [
  { value: "", label: "All Types" },
  { value: "DINE_IN", label: "Dine In" },
  { value: "TAKEAWAY", label: "Takeaway" },
  { value: "DELIVERY", label: "Delivery" },
];

const Kitchen = () => {
  const { user } = useAuth();
  const canUpdate = user?.role === "admin" || user?.role === "kitchen";

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [detailsOrderId, setDetailsOrderId] = useState(null);
  const [lastRefreshed, setLastRefreshed] = useState(null);
  const [successMessage, setSuccessMessage] = useState("");
  const [updatingOrderId, setUpdatingOrderId] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [socketStatus, setSocketStatus] = useState("connecting"); // connecting | connected | disconnected

  const requestRef = useRef(0);
  const previousSignatureRef = useRef(null);
  const hasLoadedRef = useRef(false);
  const updatingRef = useRef(false);

  const buildParams = useCallback(() => {
    const params = { limit: 50, sortBy: "createdAt", sortOrder: "asc" };
    if (statusFilter) params.status = statusFilter;
    if (typeFilter) params.orderType = typeFilter;
    if (search.trim()) params.search = search.trim();
    return params;
  }, [statusFilter, typeFilter, search]);

  const fetchOrders = useCallback(
    async (silent = false) => {
      // Skip background refresh if an update is in progress.
      if (silent && updatingRef.current) return;

      const requestId = ++requestRef.current;
      if (!silent) setLoading(true);
      setError("");

      try {
        const data = await kitchenService.getKitchenOrders(buildParams());

        if (requestId !== requestRef.current) return;

        const nextSignature = (data.orders || [])
          .map((o) => `${o._id}:${o.orderStatus}`)
          .join("|");

        if (
          hasLoadedRef.current &&
          silent &&
          previousSignatureRef.current !== null &&
          previousSignatureRef.current !== nextSignature
        ) {
          const prevIds = new Set(
            previousSignatureRef.current
              .split("|")
              .filter(Boolean)
              .map((e) => e.split(":")[0])
          );
          const newOrders = (data.orders || []).filter(
            (o) => !prevIds.has(o._id)
          );
          if (newOrders.length > 0) {
            setSuccessMessage(`New order: ${newOrders[0].orderNumber}`);
          } else {
            setSuccessMessage("Kitchen queue updated.");
          }
        }

        previousSignatureRef.current = nextSignature;
        hasLoadedRef.current = true;

        setOrders(data.orders || []);
        setLastRefreshed(new Date());
      } catch (err) {
        if (requestId !== requestRef.current) return;
        if (silent) {
          console.warn("Unable to refresh kitchen orders:", err.message);
          return;
        }
        setError(
          err.response?.data?.message || "Unable to load kitchen orders."
        );
        setOrders([]);
      } finally {
        if (!silent && requestId === requestRef.current) {
          setLoading(false);
        }
      }
    },
    [buildParams]
  );

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        fetchOrders(true);
      }
    }, POLL_INTERVAL);

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        fetchOrders(true);
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [fetchOrders]);

  // Socket.IO real-time connection
  useEffect(() => {
    const token = getAccessToken();
    if (!token) {
      setSocketStatus("disconnected");
      return;
    }

    const socket = connectKitchenSocket(token);
    if (!socket) {
      setSocketStatus("disconnected");
      return;
    }

    const handleConnect = () => setSocketStatus("connected");
    const handleDisconnect = () => setSocketStatus("disconnected");
    const handleConnectError = () => setSocketStatus("disconnected");

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("connect_error", handleConnectError);

    if (socket.connected) setSocketStatus("connected");

    // Debounced refresh to prevent overlapping requests
    let refreshTimer = null;
    const debouncedRefresh = () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => {
        fetchOrders(true);
      }, 500);
    };

    const handleOrderCreated = () => {
      debouncedRefresh();
      setSuccessMessage("New order received.");
    };

    const handleOrderUpdated = () => {
      debouncedRefresh();
    };

    onKitchenEvent("kitchen:orderCreated", handleOrderCreated);
    onKitchenEvent("kitchen:orderUpdated", handleOrderUpdated);

    return () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("connect_error", handleConnectError);
      offKitchenEvent("kitchen:orderCreated");
      offKitchenEvent("kitchen:orderUpdated");
      disconnectKitchenSocket();
    };
  }, [fetchOrders]);
  useEffect(() => {
    const timer = setInterval(() => setTick((t) => t + 1), 30000);
    return () => clearInterval(timer);
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchOrders(true).finally(() => setRefreshing(false));
  };

  const clearFilters = () => {
    setStatusFilter("");
    setTypeFilter("");
    setSearchInput("");
    setSearch("");
  };

  const handleStatusUpdate = useCallback(
    async (orderId, newStatus, cancellationReason) => {
      if (updatingRef.current) return;
      updatingRef.current = true;
      setUpdatingOrderId(orderId);
      setError("");

      try {
        const payload = { status: newStatus };
        if (cancellationReason) {
          payload.cancellationReason = cancellationReason;
        }
        const updated = await kitchenService.updateKitchenOrderStatus(
          orderId,
          payload
        );

        setOrders((prev) =>
          prev.map((o) => (o._id === updated._id ? updated : o))
        );
        previousSignatureRef.current = null;

        setSuccessMessage(
          `Order ${updated.orderNumber} is now ${ORDER_STATUS_LABELS[updated.orderStatus] || updated.orderStatus}.`
        );

        setLastRefreshed(new Date());
      } catch (err) {
        const msg =
          err.response?.data?.message || "Unable to update order status.";
        setError(msg);
        // Refetch to get latest state
        fetchOrders(true);
      } finally {
        updatingRef.current = false;
        setUpdatingOrderId(null);
      }
    },
    [fetchOrders]
  );

  const handleCancelRequest = (order) => {
    setCancelTarget(order);
  };

  const handleCancelConfirm = async (reason) => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await handleStatusUpdate(cancelTarget._id, "CANCELLED", reason);
      setCancelTarget(null);
    } finally {
      setCancelling(false);
    }
  };

  const handleCancelClose = () => {
    if (!cancelling) setCancelTarget(null);
  };

  const openDetails = (order) => setDetailsOrderId(order._id);
  const closeDetails = () => setDetailsOrderId(null);

  const handleListResync = useCallback(() => {
    fetchOrders(true);
  }, [fetchOrders]);

  const counts = {
    PENDING: orders.filter((o) => o.orderStatus === "PENDING").length,
    CONFIRMED: orders.filter((o) => o.orderStatus === "CONFIRMED").length,
    PREPARING: orders.filter((o) => o.orderStatus === "PREPARING").length,
    READY: orders.filter((o) => o.orderStatus === "READY").length,
    total: orders.length,
  };

  const hasActiveFilters = Boolean(statusFilter || typeFilter || search.trim());

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Kitchen Display</h1>
          <p className="mt-1 text-sm text-gray-500">
            Active orders for the kitchen. Auto-refreshes every 15 seconds.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
              socketStatus === "connected"
                ? "bg-emerald-50 text-emerald-700"
                : socketStatus === "connecting"
                  ? "bg-amber-50 text-amber-700"
                  : "bg-gray-100 text-gray-500"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                socketStatus === "connected"
                  ? "bg-emerald-500"
                  : socketStatus === "connecting"
                    ? "bg-amber-500"
                    : "bg-gray-400"
              }`}
            />
            {socketStatus === "connected"
              ? "Live"
              : socketStatus === "connecting"
                ? "Connecting..."
                : "Polling"}
          </span>
          {lastRefreshed && (
            <span className="text-xs text-gray-400">
              Last updated {formatTime(lastRefreshed)}
            </span>
          )}
          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading || refreshing || updatingRef.current}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw
              size={17}
              className={refreshing ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>
      </div>

      {successMessage && (
        <Toast
          type="success"
          message={successMessage}
          onClose={() => setSuccessMessage("")}
          duration={4000}
        />
      )}

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[
          { label: "New", value: counts.PENDING, color: "bg-amber-50 text-amber-700" },
          { label: "Confirmed", value: counts.CONFIRMED, color: "bg-blue-50 text-blue-700" },
          { label: "Preparing", value: counts.PREPARING, color: "bg-indigo-50 text-indigo-700" },
          { label: "Ready", value: counts.READY, color: "bg-emerald-50 text-emerald-700" },
          { label: "Total Active", value: counts.total, color: "bg-gray-100 text-gray-700" },
        ].map((card) => (
          <div
            key={card.label}
            className={`rounded-xl px-4 py-3 ${card.color}`}
          >
            <p className="text-xs font-medium opacity-80">{card.label}</p>
            <p className="text-2xl font-bold">{card.value}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-1.5">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => setStatusFilter(f.value)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                statusFilter === f.value
                  ? "bg-orange-500 text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700"
        >
          {TYPE_FILTERS.map((f) => (
            <option key={f.value} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>

        <div className="relative flex-1 sm:max-w-xs">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search order number..."
            className="w-full rounded-lg border border-gray-200 bg-white py-1.5 pl-9 pr-3 text-xs text-gray-700 outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
          />
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="text-xs font-medium text-orange-600 hover:text-orange-700"
          >
            Clear filters
          </button>
        )}
      </div>

      {/* Content */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-48 animate-pulse rounded-2xl bg-gray-100"
            />
          ))}
        </div>
      ) : error ? (
        <div className="flex flex-col items-center py-16 text-center">
          <AlertCircle className="mb-3 text-red-400" size={40} />
          <p className="font-medium text-gray-900">Unable to load kitchen orders</p>
          <p className="mt-1 text-sm text-gray-500">{error}</p>
          <button
            type="button"
            onClick={() => fetchOrders()}
            className="mt-4 rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-orange-600"
          >
            Try again
          </button>
        </div>
      ) : orders.length === 0 ? (
        <div className="flex flex-col items-center py-16 text-center">
          <UtensilsCrossed className="mb-3 text-gray-300" size={48} />
          <p className="font-medium text-gray-900">
            No active kitchen orders right now.
          </p>
          <p className="mt-1 text-sm text-gray-500">
            New orders will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {orders.map((order) => (
            <KitchenOrderCard
              key={order._id}
              order={order}
              canUpdate={canUpdate}
              isUpdating={updatingOrderId === order._id}
              onSelect={openDetails}
              onStatusUpdate={handleStatusUpdate}
              onCancel={handleCancelRequest}
            />
          ))}
        </div>
      )}

      {detailsOrderId && (
        <KitchenOrderDetailsModal
          key={detailsOrderId}
          orderId={detailsOrderId}
          canUpdate={canUpdate}
          isUpdating={updatingOrderId === detailsOrderId}
          onClose={closeDetails}
          onStatusUpdate={handleStatusUpdate}
          onCancel={handleCancelRequest}
          onListRefresh={handleListResync}
        />
      )}

      {cancelTarget && (
        <KitchenCancelModal
          order={cancelTarget}
          onClose={handleCancelClose}
          onConfirm={handleCancelConfirm}
          submitting={cancelling}
        />
      )}
    </div>
  );
};

export default Kitchen;