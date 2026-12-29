import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Plus, RefreshCw } from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import Toast from "../../components/common/Toast";
import OrderFilters from "../../components/orders/OrderFilters";
import OrderSummaryCards from "../../components/orders/OrderSummaryCards";
import OrderTable from "../../components/orders/OrderTable";
import OrderDetailsModal from "../../components/orders/OrderDetailsModal";
import orderService from "../../services/orderService";
import {
  ORDER_STATUS_LABELS,
  canCreateOrderRole,
  canUpdateStatusRole,
} from "../../utils/orderFormat";

const PAGE_LIMIT = 10;
const DEFAULT_SORT = "-createdAt";

const Orders = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const canUpdate = canUpdateStatusRole(user?.role);
  const canCreate = canCreateOrderRole(user?.role);

  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [summary, setSummary] = useState(null);
  const [readyCount, setReadyCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [orderType, setOrderType] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sortBy, setSortBy] = useState(DEFAULT_SORT);
  const [page, setPage] = useState(1);

  const [detailsOrderId, setDetailsOrderId] = useState(null);
  const [successMessage, setSuccessMessage] = useState("");

  const requestRef = useRef(0);

  const previousSignatureRef = useRef(null);
  const hasLoadedRef = useRef(false);

  const buildParams = useCallback(
    (overrides = {}) => {
      const sortParam = sortBy.startsWith("-") ? sortBy.slice(1) : sortBy;
      const sortOrder = sortBy.startsWith("-") ? "desc" : "asc";
      return {
        page: overrides.page ?? page,
        limit: PAGE_LIMIT,
        ...(search.trim() && { search: search.trim() }),
        ...(status && { status }),
        ...(orderType && { orderType }),
        ...(dateFrom && { startDate: dateFrom }),
        ...(dateTo && { endDate: dateTo }),
        ...(sortParam && { sortBy: sortParam }),
        sortOrder,
        includeSummary: "true",
        ...overrides,
      };
    },
    [page, search, status, orderType, dateFrom, dateTo, sortBy]
  );

  const buildReadyParams = useCallback(() => {
    const sortParam = sortBy.startsWith("-") ? sortBy.slice(1) : sortBy;
    const sortOrder = sortBy.startsWith("-") ? "desc" : "asc";
    const params = {
      page: 1,
      limit: 1,
      ...(search.trim() && { search: search.trim() }),
      ...(orderType && { orderType }),
      ...(dateFrom && { startDate: dateFrom }),
      ...(dateTo && { endDate: dateTo }),
      ...(sortParam && { sortBy: sortParam }),
      sortOrder,
    };
    return params;
  }, [search, orderType, dateFrom, dateTo, sortBy]);

  const fetchOrders = useCallback(
    async (overrides = {}, silent = false) => {
      const requestId = ++requestRef.current;

      if (!silent) setLoading(true);
      setListError("");

      try {
        const data = await orderService.getOrders(buildParams(overrides));

        if (requestId !== requestRef.current) return;

        const nextSignature = (data.orders || [])
          .map((order) => `${order._id}:${order.orderStatus}`)
          .join("|");

        if (
          hasLoadedRef.current &&
          silent &&
          previousSignatureRef.current !== null &&
          previousSignatureRef.current !== nextSignature
        ) {
          const previousIds = new Set(
            previousSignatureRef.current
              .split("|")
              .filter(Boolean)
              .map((entry) => entry.split(":")[0])
          );
          const newOrders = (data.orders || []).filter(
            (order) => !previousIds.has(order._id)
          );

          if (newOrders.length > 0) {
            setSuccessMessage(
              `New order received: ${newOrders[0].orderNumber}`
            );
          } else {
            setSuccessMessage("An order status was updated.");
          }
        }

        previousSignatureRef.current = nextSignature;
        hasLoadedRef.current = true;

        setOrders(data.orders || []);

        setPagination({
          page: data.pagination?.page ?? overrides.page ?? page,
          limit: data.pagination?.limit ?? PAGE_LIMIT,
          total: data.pagination?.total ?? 0,
          totalPages: data.pagination?.totalPages ?? 1,
          hasNextPage: Boolean(data.pagination?.hasNextPage),
          hasPrevPage: Boolean(data.pagination?.hasPrevPage),
        });

        setSummary(data.summary ?? null);
      } catch (err) {
        if (requestId !== requestRef.current) return;

        if (silent) {
          console.warn("Unable to refresh orders:", err.message);
          return;
        }

        setListError(
          err.response?.data?.message ||
            "Unable to load orders. Please try again."
        );
        setOrders([]);
      } finally {
        if (!silent && requestId === requestRef.current) {
          setLoading(false);
        }
      }
    },
    [buildParams, page]
  );

  const fetchReadyCount = useCallback(async () => {
    try {
      const count = await orderService.getOrderCountByStatus(
        "READY",
        buildReadyParams()
      );

      setReadyCount(count);
    } catch {
      setReadyCount(0);
    }
  }, [buildReadyParams]);

  const refreshList = useCallback(() => {
    fetchOrders({}, true);
    fetchReadyCount();
  }, [fetchOrders, fetchReadyCount]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        fetchOrders({}, true);
        fetchReadyCount();
      }
    }, 15000);

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        fetchOrders({}, true);
        fetchReadyCount();
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [fetchOrders, fetchReadyCount]);

  const handleSearchChange = (value) => setSearchInput(value);

  const handleStatusChange = (value) => {
    setStatus(value);
    setPage(1);
  };

  const handleOrderTypeChange = (value) => {
    setOrderType(value);
    setPage(1);
  };

  const handleDateFromChange = (value) => {
    setDateFrom(value);
    setPage(1);
  };

  const handleDateToChange = (value) => {
    setDateTo(value);
    setPage(1);
  };

  const handleSortByChange = (value) => {
    setSortBy(value);
    setPage(1);
  };

  const clearFilters = () => {
    setSearchInput("");
    setSearch("");
    setStatus("");
    setOrderType("");
    setDateFrom("");
    setDateTo("");
    setSortBy(DEFAULT_SORT);
    setPage(1);
  };

  const handleRetry = () => fetchOrders();

  const handleRefresh = () => {
    setRefreshing(true);
    fetchOrders({}, true).finally(() => setRefreshing(false));
  };

  const openDetails = (order) => setDetailsOrderId(order._id);

  const closeDetails = () => {
    setDetailsOrderId(null);

    if (searchParams.has("id")) {
      const next = new URLSearchParams(searchParams);
      next.delete("id");
      setSearchParams(next, { replace: true });
    }
  };

  useEffect(() => {
    const orderId = searchParams.get("id");
    if (orderId) setDetailsOrderId(orderId);
  }, [searchParams]);

  const handleOrderUpdated = useCallback(
    (updated) => {
      setOrders((current) =>
        current.map((order) =>
          order._id === updated._id ? updated : order
        )
      );

      setSuccessMessage(
        `Order ${updated.orderNumber} is now ${
          ORDER_STATUS_LABELS[updated.orderStatus] ||
          updated.orderStatus
        }.`
      );

      refreshList();
    },
    [refreshList]
  );

  const handleListResync = useCallback(() => {
    refreshList();
  }, [refreshList]);

  const hasActiveFilters = Boolean(
    search.trim() || status || orderType || dateFrom || dateTo
  );

  const summaryScope = status
    ? "Excludes the active status filter"
    : hasActiveFilters
      ? "Based on the current search and filters"
      : "All orders in your restaurant";

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Orders</h1>
          <p className="mt-1 text-sm text-gray-500">
            Track, filter and update order status across your restaurant.
          </p>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={() => navigate("/orders/new")}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600"
          >
            <Plus size={17} />
            New order
          </button>
        )}

        <button
          type="button"
          onClick={handleRefresh}
          disabled={loading || refreshing}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw
            size={17}
            className={refreshing ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {successMessage && (
        <Toast
          type="success"
          message={successMessage}
          onClose={() => setSuccessMessage("")}
          duration={5000}
        />
      )}

      <OrderSummaryCards
        summary={summary}
        readyCount={readyCount}
        loading={loading}
      />

      <p className="-mt-3 px-1 text-xs text-gray-500">
        {summaryScope}
      </p>

      <OrderFilters
        searchInput={searchInput}
        onSearchChange={handleSearchChange}
        status={status}
        onStatusChange={handleStatusChange}
        orderType={orderType}
        onOrderTypeChange={handleOrderTypeChange}
        dateFrom={dateFrom}
        onDateFromChange={handleDateFromChange}
        dateTo={dateTo}
        onDateToChange={handleDateToChange}
        sortBy={sortBy}
        onSortByChange={handleSortByChange}
        hasActiveFilters={hasActiveFilters}
        onClearFilters={clearFilters}
      />

      <OrderTable
        orders={orders}
        loading={loading}
        error={listError}
        pagination={pagination}
        page={page}
        hasActiveFilters={hasActiveFilters}
        onPageChange={setPage}
        onOpen={openDetails}
        onRetry={handleRetry}
        onClearFilters={clearFilters}
      />

      {detailsOrderId && (
        <OrderDetailsModal
          key={detailsOrderId}
          orderId={detailsOrderId}
          canUpdate={canUpdate}
          onClose={closeDetails}
          onSuccess={handleOrderUpdated}
          onListRefresh={handleListResync}
        />
      )}
    </div>
  );
};

export default Orders;