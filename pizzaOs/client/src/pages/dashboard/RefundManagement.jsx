import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, RefreshCw } from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import Toast from "../../components/common/Toast";
import RefundFilters from "../../components/orders/RefundFilters";
import RefundTable from "../../components/orders/RefundTable";
import billingService from "../../services/billingService";
import {
  canUpdateStatusRole,
} from "../../utils/orderFormat";

const PAGE_LIMIT = 10;

const RefundManagement = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const canManage = canUpdateStatusRole(user?.role);

  const [refunds, setRefunds] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [refundType, setRefundType] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);

  const [successMessage, setSuccessMessage] = useState("");

  const requestRef = useRef(0);
  const previousSignatureRef = useRef(null);
  const hasLoadedRef = useRef(false);

  const buildParams = useCallback(
    (overrides = {}) => {
      return {
        page: overrides.page ?? page,
        limit: PAGE_LIMIT,
        ...(search.trim() && { search: search.trim() }),
        ...(status && { status }),
        ...(refundType && { refundType }),
        ...(dateFrom && { from: dateFrom }),
        ...(dateTo && { to: dateTo }),
        ...overrides,
      };
    },
    [page, search, status, refundType, dateFrom, dateTo]
  );

  const fetchRefunds = useCallback(
    async (overrides = {}, silent = false) => {
      const requestId = ++requestRef.current;

      if (!silent) setLoading(true);
      setListError("");

      try {
        const data = await billingService.listRefunds(buildParams(overrides));

        if (requestId !== requestRef.current) return;

        const nextSignature = (data.refunds || [])
          .map((refund) => `${refund._id}:${refund.status}`)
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
          const newRefunds = (data.refunds || []).filter(
            (refund) => !previousIds.has(refund._id)
          );

          if (newRefunds.length > 0) {
            setSuccessMessage(
              `New refund processed: ${newRefunds[0].refundNumber}`
            );
          } else {
            setSuccessMessage("A refund status was updated.");
          }
        }

        previousSignatureRef.current = nextSignature;
        hasLoadedRef.current = true;

        setRefunds(data.refunds || []);

        setPagination({
          page: data.pagination?.page ?? overrides.page ?? page,
          limit: data.pagination?.limit ?? PAGE_LIMIT,
          total: data.pagination?.total ?? 0,
          totalPages: data.pagination?.totalPages ?? 1,
          hasNextPage: Boolean(data.pagination?.hasNextPage),
          hasPrevPage: Boolean(data.pagination?.hasPrevPage),
        });
      } catch (err) {
        if (requestId !== requestRef.current) return;

        if (silent) {
          console.warn("Unable to refresh refunds:", err.message);
          return;
        }

        setListError(
          err.response?.data?.message ||
            "Unable to load refunds. Please try again."
        );
        setRefunds([]);
      } finally {
        if (!silent && requestId === requestRef.current) {
          setLoading(false);
        }
      }
    },
    [buildParams, page]
  );

  const refreshList = useCallback(() => {
    fetchRefunds({}, true);
  }, [fetchRefunds]);

  useEffect(() => {
    fetchRefunds();
  }, [fetchRefunds]);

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
        fetchRefunds({}, true);
      }
    }, 15000);

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        fetchRefunds({}, true);
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [fetchRefunds]);

  const handleSearchChange = (value) => setSearchInput(value);

  const handleStatusChange = (value) => {
    setStatus(value);
    setPage(1);
  };

  const handleRefundTypeChange = (value) => {
    setRefundType(value);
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

  const clearFilters = () => {
    setSearchInput("");
    setSearch("");
    setStatus("");
    setRefundType("");
    setDateFrom("");
    setDateTo("");
    setPage(1);
  };

  const handleRetry = () => fetchRefunds();

  const handleRefresh = () => {
    setRefreshing(true);
    fetchRefunds({}, true).finally(() => setRefreshing(false));
  };

  const handleCreateRefund = () => {
    navigate("/refunds/new");
  };

  const openDetails = (refund) => navigate(`/refunds/${refund._id}`);

  const handleListResync = useCallback(() => {
    refreshList();
  }, [refreshList]);

  const hasActiveFilters = Boolean(
    search.trim() || status || refundType || dateFrom || dateTo
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Refunds</h1>
          <p className="mt-1 text-sm text-gray-500">
            Track, filter and manage refunds across your restaurant.
          </p>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={handleCreateRefund}
            disabled={loading || refreshing}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:opacity-50"
          >
            <Plus size={17} />
            New refund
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

      {listError && (
        <Toast
          type="error"
          message={listError}
          onClose={() => setListError("")}
          duration={5000}
        />
      )}

      <RefundFilters
        searchInput={searchInput}
        onSearchChange={handleSearchChange}
        status={status}
        onStatusChange={handleStatusChange}
        refundType={refundType}
        onRefundTypeChange={handleRefundTypeChange}
        dateFrom={dateFrom}
        onDateFromChange={handleDateFromChange}
        dateTo={dateTo}
        onDateToChange={handleDateToChange}
        hasActiveFilters={hasActiveFilters}
        onClearFilters={clearFilters}
      />

      <RefundTable
        refunds={refunds}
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
    </div>
  );
};

export default RefundManagement;
