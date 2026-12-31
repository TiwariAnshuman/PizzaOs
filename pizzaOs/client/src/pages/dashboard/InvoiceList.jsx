import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { RefreshCw, Filter, FileText, Printer, ChevronLeft, ChevronRight } from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import Toast from "../../components/common/Toast";
import billingService from "../../services/billingService";
import { formatInr, formatDateTime } from "../../utils/orderFormat";

const PAGE_LIMIT = 10;

const INVOICE_STATUS_LABELS = {
  ISSUED: "Issued",
  VOIDED: "Voided",
};

const INVOICE_STATUS_STYLES = {
  ISSUED: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  VOIDED: "bg-rose-50 text-rose-700 ring-rose-600/20",
};

const PAYMENT_STATUS_LABELS = {
  UNPAID: "Unpaid",
  PARTIALLY_PAID: "Partially Paid",
  PAID: "Paid",
};

const PAYMENT_STATUS_STYLES = {
  UNPAID: "bg-amber-50 text-amber-700 ring-amber-600/20",
  PARTIALLY_PAID: "bg-blue-50 text-blue-700 ring-blue-600/20",
  PAID: "bg-teal-50 text-teal-700 ring-teal-600/20",
};

const InvoiceList = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const canManage = user ? ["admin", "manager", "cashier"].includes(user.role) : false;

  const [invoices, setInvoices] = useState([]);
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
  const [invoiceStatus, setInvoiceStatus] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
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
        ...(search.trim() && { invoiceNumber: search.trim() }),
        ...(invoiceStatus && { status: invoiceStatus }),
        ...(paymentStatus && { paymentStatus }),
        ...(dateFrom && { from: dateFrom }),
        ...(dateTo && { to: dateTo }),
        ...overrides,
      };
    },
    [page, search, invoiceStatus, paymentStatus, dateFrom, dateTo]
  );

  const fetchInvoices = useCallback(
    async (overrides = {}, silent = false) => {
      const requestId = ++requestRef.current;

      if (!silent) setLoading(true);
      setListError("");

      try {
        const data = await billingService.listInvoices(buildParams(overrides));

        if (requestId !== requestRef.current) return;

        const nextSignature = (data.invoices || [])
          .map((invoice) => `${invoice._id}:${invoice.status}:${invoice.paymentStatusSnapshot}`)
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
          const newInvoices = (data.invoices || []).filter(
            (invoice) => !previousIds.has(invoice._id)
          );

          if (newInvoices.length > 0) {
            setSuccessMessage(`New invoice ${newInvoices[0].invoiceNumber} detected.`);
          } else {
            setSuccessMessage("An invoice status was updated.");
          }
        }

        previousSignatureRef.current = nextSignature;
        hasLoadedRef.current = true;

        setInvoices(data.invoices || []);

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
          console.warn("Unable to refresh invoices:", err.message);
          return;
        }

        setListError(
          err.response?.data?.message || "Unable to load invoices. Please try again."
        );
        setInvoices([]);
      } finally {
        if (!silent && requestId === requestRef.current) {
          setLoading(false);
        }
      }
    },
    [buildParams, page]
  );

  const refreshList = useCallback(() => {
    fetchInvoices({}, true);
  }, [fetchInvoices]);

  useEffect(() => {
    fetchInvoices();
  }, [fetchInvoices]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchInput]);

  const handleSearchChange = (value) => setSearchInput(value);

  const handleInvoiceStatusChange = (value) => {
    setInvoiceStatus(value);
    setPage(1);
  };

  const handlePaymentStatusChange = (value) => {
    setPaymentStatus(value);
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
    setInvoiceStatus("");
    setPaymentStatus("");
    setDateFrom("");
    setDateTo("");
    setPage(1);
  };

  const handleRetry = () => fetchInvoices();

  const handleRefresh = () => {
    setRefreshing(true);
    fetchInvoices({}, true).finally(() => setRefreshing(false));
  };

  const openInvoice = (invoice) => navigate(`/invoices/${invoice._id}`);
  const openReceipt = (invoice) => navigate(`/invoices/${invoice._id}/receipt`);

  const handleListResync = useCallback(() => {
    refreshList();
  }, [refreshList]);

  const hasActiveFilters = Boolean(
    search.trim() || invoiceStatus || paymentStatus || dateFrom || dateTo
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Invoices</h1>
          <p className="mt-1 text-sm text-gray-500">
            View, filter, and manage invoices across your restaurant.
          </p>
        </div>

        <div className="flex gap-2">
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

      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm">
            <Filter size={16} className="text-gray-500" />
            <span className="font-medium text-gray-700">Filters</span>
          </div>

          <div className="flex gap-2 flex-wrap">
            <select
              value={invoiceStatus}
              onChange={(e) => handleInvoiceStatusChange(e.target.value)}
              className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-orange-500"
            >
              <option value="">All Status</option>
              <option value="ISSUED">Issued</option>
              <option value="VOIDED">Voided</option>
            </select>

            <select
              value={paymentStatus}
              onChange={(e) => handlePaymentStatusChange(e.target.value)}
              className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-orange-500"
            >
              <option value="">All Payment</option>
              <option value="UNPAID">Unpaid</option>
              <option value="PARTIALLY_PAID">Partially Paid</option>
              <option value="PAID">Paid</option>
            </select>

            <input
              type="date"
              value={dateFrom}
              onChange={(e) => handleDateFromChange(e.target.value)}
              className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-orange-500"
            />

            <input
              type="date"
              value={dateTo}
              onChange={(e) => handleDateToChange(e.target.value)}
              className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-orange-500"
            />

            <button
              type="button"
              onClick={clearFilters}
              disabled={!hasActiveFilters}
              className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-600 transition hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Clear
            </button>
          </div>
        </div>

        <div className="relative w-full sm:w-96">
          <input
            type="search"
            value={searchInput}
            onChange={handleSearchChange}
            placeholder="Search invoice number..."
            aria-label="Search invoice number"
            className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-10 pr-10 text-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-gray-500">
          <RefreshCw className="animate-spin mb-2" size={20} />
          <p>Loading invoices...</p>
        </div>
      ) : invoices.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-gray-200 bg-white px-6 py-14 text-center">
          <p className="font-semibold text-gray-900">No invoices found</p>
          <p className="mt-1 text-sm text-gray-500">
            {hasActiveFilters
              ? "Try adjusting your search or filters."
              : "No invoices have been issued yet."}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 rounded-lg border border-orange-200 bg-orange-50 px-4 py-2 text-sm font-semibold text-orange-700 transition hover:border-orange-300 hover:text-orange-800"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[800px] text-left text-sm">
            <thead className="bg-gray-50">
              <tr className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                <th className="px-5 py-4">Invoice #</th>
                <th className="px-5 py-4">Order</th>
                <th className="px-5 py-4">Issued At</th>
                <th className="px-5 py-4 text-right">Total</th>
                <th className="px-5 py-4 text-right">Paid</th>
                <th className="px-5 py-4">Payment Status</th>
                <th className="px-5 py-4">Invoice Status</th>
                <th className="px-5 py-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {invoices.map((invoice) => (
                <tr
                  key={invoice._id}
                  className="transition hover:bg-gray-50"
                >
                  <td className="px-5 py-4 text-sm font-semibold text-gray-800">
                    {invoice.invoiceNumber}
                  </td>
                  <td className="px-5 py-4 text-sm text-gray-600">
                    {invoice.orderNumber || `#${String(invoice.orderId).slice(-6)}`}
                  </td>
                  <td className="px-5 py-4 text-sm text-gray-600">
                    {formatDateTime(invoice.issuedAt)}
                  </td>
                  <td className="px-5 py-4 text-sm font-semibold text-gray-800 text-right">
                    {formatInr(invoice.totalAmount)}
                  </td>
                  <td className="px-5 py-4 text-sm text-gray-600 text-right">
                    {formatInr(invoice.totalPaidSnapshot || 0)}
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${
                        PAYMENT_STATUS_STYLES[invoice.paymentStatusSnapshot] ||
                        PAYMENT_STATUS_STYLES.UNPAID
                      }`}
                    >
                      {PAYMENT_STATUS_LABELS[invoice.paymentStatusSnapshot] || invoice.paymentStatusSnapshot}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${
                        INVOICE_STATUS_STYLES[invoice.status] ||
                        INVOICE_STATUS_STYLES.ISSUED
                      }`}
                    >
                      {INVOICE_STATUS_LABELS[invoice.status] || invoice.status}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => openInvoice(invoice)}
                        className="inline-flex items-center justify-center gap-1 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 transition hover:bg-gray-50"
                      >
                        View
                      </button>
                      <button
                        type="button"
                        onClick={() => openReceipt(invoice)}
                        className="inline-flex items-center justify-center gap-1 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 transition hover:bg-gray-50"
                      >
                        Receipt
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-4 flex items-center justify-between">
            <p className="text-xs text-gray-500">
              Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={!pagination.hasPrevPage}
                className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm disabled:opacity-50"
              >
                <ChevronLeft size={14} /> Prev
              </button>
              <button
                type="button"
                onClick={() => setPage((p) => p + 1)}
                disabled={!pagination.hasNextPage}
                className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm disabled:opacity-50"
              >
                Next <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default InvoiceList;
