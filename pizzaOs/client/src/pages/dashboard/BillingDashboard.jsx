import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Loader2,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Receipt,
  CreditCard,
  AlertTriangle,
  BarChart3,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import Toast from "../../components/common/Toast";
import billingService from "../../services/billingService";
import { formatInr } from "../../utils/orderFormat";

const PERIODS = [
  { value: "today", label: "Today" },
  { value: "last7days", label: "Last 7 Days" },
  { value: "last30days", label: "Last 30 Days" },
  { value: "thismonth", label: "This Month" },
];

const BillingDashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [period, setPeriod] = useState("last30days");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null);

  const [overview, setOverview] = useState(null);
  const [payments, setPayments] = useState(null);
  const [refunds, setRefunds] = useState(null);
  const [outstanding, setOutstanding] = useState(null);
  const [trends, setTrends] = useState(null);
  const [transactions, setTransactions] = useState(null);
  const [txPage, setTxPage] = useState(1);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = { period };
      const [ov, pay, ref, out, tr, tx] = await Promise.all([
        billingService.getAnalyticsOverview(params),
        billingService.getAnalyticsPayments(params),
        billingService.getAnalyticsRefunds(params),
        billingService.getAnalyticsOutstanding(),
        billingService.getAnalyticsTrends(params),
        billingService.getAnalyticsTransactions({ ...params, page: txPage }),
      ]);
      setOverview(ov);
      setPayments(pay);
      setRefunds(ref);
      setOutstanding(out);
      setTrends(tr);
      setTransactions(tx);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load analytics data.");
    } finally {
      setLoading(false);
    }
  }, [period, txPage]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleRefresh = () => {
    fetchData();
  };

  const handlePeriodChange = (newPeriod) => {
    setPeriod(newPeriod);
    setTxPage(1);
  };

  const formatPct = (val) => {
    if (val === null || val === undefined) return "—";
    return `${val >= 0 ? "+" : ""}${val.toFixed(1)}%`;
  };

  const formatChange = (current, previous) => {
    if (!previous || previous === 0) return null;
    const change = ((current - previous) / previous) * 100;
    return change;
  };

  if (loading && !overview) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-gray-500">
        <Loader2 className="animate-spin mb-2" size={20} />
        <p>Loading billing dashboard...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <Toast type="error" message={error} onClose={() => setError("")} duration={5000} />
        <button type="button" onClick={handleRefresh} className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50">
          <RefreshCw size={17} /> Retry
        </button>
      </div>
    );
  }

  const gross = overview?.grossCollections || 0;
  const refundsTotal = overview?.successfulRefunds || 0;
  const net = overview?.netCollections || 0;
  const prevNet = overview?.previousPeriod?.netCollections || 0;
  const netChange = formatChange(net, prevNet);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Billing & Financial Overview</h1>
          <p className="mt-1 text-sm text-gray-500">
            Revenue, payments, refunds and outstanding balances.
          </p>
        </div>
        <div className="flex gap-2">
          <select
            value={period}
            onChange={(e) => handlePeriodChange(e.target.value)}
            className="rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-orange-500"
          >
            {PERIODS.map((p) => (
              <option key={p.value} value={p.value}>{p.label}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw size={17} className={loading ? "animate-spin" : ""} /> Refresh
          </button>
        </div>
      </div>

      {toast && <Toast type={toast.type} message={toast.message} onClose={() => setToast(null)} duration={4000} />}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Gross Collections</p>
            <DollarSign size={18} className="text-emerald-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-gray-900">{formatInr(gross)}</p>
          <p className="mt-1 text-xs text-gray-500">{overview?.successfulPaymentCount || 0} successful payments</p>
          {overview?.previousPeriod && (
            <p className="mt-1 text-xs text-gray-400">
              Prev: {formatInr(overview.previousPeriod.grossCollections)}
            </p>
          )}
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Successful Refunds</p>
            <TrendingDown size={18} className="text-rose-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-gray-900">{formatInr(refundsTotal)}</p>
          <p className="mt-1 text-xs text-gray-500">{overview?.successfulRefundCount || 0} successful refunds</p>
          {overview?.previousPeriod && (
            <p className="mt-1 text-xs text-gray-400">
              Prev: {formatInr(overview.previousPeriod.successfulRefunds)}
            </p>
          )}
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Net Collections</p>
            {netChange !== null && netChange >= 0 ? (
              <TrendingUp size={18} className="text-emerald-500" />
            ) : (
              <TrendingDown size={18} className="text-rose-500" />
            )}
          </div>
          <p className="mt-2 text-2xl font-bold text-gray-900">{formatInr(net)}</p>
          {netChange !== null && (
            <p className={`mt-1 text-xs font-medium ${netChange >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
              {formatPct(netChange)} vs previous period
            </p>
          )}
          {netChange === null && (
            <p className="mt-1 text-xs text-gray-400">No previous period data</p>
          )}
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Outstanding Payments</p>
            <AlertTriangle size={18} className="text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-gray-900">{formatInr(outstanding?.totalOutstanding || 0)}</p>
          <p className="mt-1 text-xs text-gray-500">{outstanding?.ordersWithOutstanding || 0} orders with outstanding balances</p>
          <p className="mt-1 text-xs text-gray-400">
            {outstanding?.unpaid?.count || 0} unpaid, {outstanding?.partiallyPaid?.count || 0} partial
          </p>
        </div>
      </div>

      {/* Revenue Trend Chart (SVG) */}
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Revenue Trend</h2>
        {trends?.trends?.length > 0 ? (
          <div className="overflow-x-auto">
            <svg
              viewBox={`0 0 ${Math.max(trends.trends.length * 60, 300) + 60} 220`}
              className="w-full"
              style={{ minWidth: "300px" }}
            >
              {(() => {
                const data = trends.trends;
                const maxVal = Math.max(...data.map((d) => Math.max(d.grossCollections, d.netCollections, d.successfulRefunds)), 1);
                const barWidth = 16;
                const gap = 44;
                const chartHeight = 160;
                const baseY = 180;

                return data.map((d, i) => {
                  const x = 40 + i * gap;
                  const grossH = (d.grossCollections / maxVal) * chartHeight;
                  const refundH = (d.successfulRefunds / maxVal) * chartHeight;
                  const netH = (d.netCollections / maxVal) * chartHeight;
                  return (
                    <g key={d.date}>
                      <rect x={x} y={baseY - grossH} width={barWidth} height={grossH} fill="#10b981" rx="2" />
                      <rect x={x + barWidth + 2} y={baseY - refundH} width={barWidth} height={refundH} fill="#f43f5e" rx="2" />
                      <text x={x + barWidth} y={baseY + 14} textAnchor="middle" fontSize="9" fill="#6b7280">
                        {d.date.slice(5)}
                      </text>
                    </g>
                  );
                });
              })()}
              {/* Legend */}
              <g transform="translate(40, 10)">
                <rect width="12" height="12" fill="#10b981" rx="2" />
                <text x="16" y="10" fontSize="10" fill="#374151">Gross</text>
                <rect x="70" width="12" height="12" fill="#f43f5e" rx="2" />
                <text x="86" y="10" fontSize="10" fill="#374151">Refunds</text>
              </g>
            </svg>
          </div>
        ) : (
          <p className="text-sm text-gray-500 text-center py-8">No trend data available for this period.</p>
        )}
      </div>

      {/* Payment Method + Refund Overview */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Payment Method Distribution */}
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Payment Method Distribution</h2>
          {payments?.distribution?.length > 0 ? (
            <div className="space-y-3">
              {payments.distribution.map((p) => (
                <div key={p.method} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-3 w-3 rounded-full bg-orange-500" />
                    <span className="text-sm font-medium text-gray-900">{p.method}</span>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-gray-900">{formatInr(p.amount)}</p>
                    <p className="text-xs text-gray-500">{p.count} txns · {p.percentage}%</p>
                  </div>
                </div>
              ))}
              <div className="border-t border-gray-100 pt-3 flex justify-between">
                <span className="text-sm font-medium text-gray-700">Total</span>
                <span className="text-sm font-bold text-gray-900">{formatInr(payments.totalAmount)}</span>
              </div>
            </div>
          ) : (
            <p className="text-sm text-gray-500 text-center py-8">No payment data available.</p>
          )}
        </div>

        {/* Refund Overview */}
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Refund Overview</h2>
            <button
              type="button"
              onClick={() => navigate("/refunds")}
              className="text-sm font-medium text-orange-600 hover:text-orange-700"
            >
              View All →
            </button>
          </div>
          {refunds ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-700">Total Requests</span>
                <span className="text-sm font-semibold text-gray-900">{refunds.totalRequests}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-700">Succeeded</span>
                <div className="text-right">
                  <span className="text-sm font-semibold text-teal-600">{refunds.succeeded.count}</span>
                  <span className="text-xs text-gray-500 ml-2">{formatInr(refunds.succeeded.amount)}</span>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-700">Pending</span>
                <div className="text-right">
                  <span className="text-sm font-semibold text-amber-600">{refunds.pending.count}</span>
                  <span className="text-xs text-gray-500 ml-2">{formatInr(refunds.pending.amount)}</span>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-700">Failed</span>
                <div className="text-right">
                  <span className="text-sm font-semibold text-rose-600">{refunds.failed.count}</span>
                  <span className="text-xs text-gray-500 ml-2">{formatInr(refunds.failed.amount)}</span>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-700">Cancelled</span>
                <div className="text-right">
                  <span className="text-sm font-semibold text-gray-500">{refunds.cancelled.count}</span>
                  <span className="text-xs text-gray-500 ml-2">{formatInr(refunds.cancelled.amount)}</span>
                </div>
              </div>
              <div className="border-t border-gray-100 pt-3 flex justify-between">
                <span className="text-sm font-medium text-gray-700">Success Rate</span>
                <span className="text-sm font-bold text-gray-900">{refunds.successRate}%</span>
              </div>
            </div>
          ) : (
            <p className="text-sm text-gray-500 text-center py-8">No refund data available.</p>
          )}
        </div>
      </div>

      {/* Outstanding Payments */}
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Outstanding Payments</h2>
        {outstanding ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-lg border border-gray-100 p-4">
              <p className="text-xs font-medium text-gray-500">Unpaid Orders</p>
              <p className="mt-1 text-xl font-bold text-gray-900">{outstanding.unpaid.count}</p>
              <p className="text-sm text-gray-500">{formatInr(outstanding.unpaid.outstandingAmount)}</p>
            </div>
            <div className="rounded-lg border border-gray-100 p-4">
              <p className="text-xs font-medium text-gray-500">Partially Paid</p>
              <p className="mt-1 text-xl font-bold text-gray-900">{outstanding.partiallyPaid.count}</p>
              <p className="text-sm text-gray-500">{formatInr(outstanding.partiallyPaid.outstandingAmount)}</p>
            </div>
            <div className="rounded-lg border border-gray-100 p-4">
              <p className="text-xs font-medium text-gray-500">Total Outstanding</p>
              <p className="mt-1 text-xl font-bold text-amber-600">{formatInr(outstanding.totalOutstanding)}</p>
              <p className="text-sm text-gray-500">{outstanding.ordersWithOutstanding} orders</p>
            </div>
          </div>
        ) : (
          <p className="text-sm text-gray-500 text-center py-8">No outstanding data available.</p>
        )}
      </div>

      {/* Recent Transactions */}
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Recent Transactions</h2>
        {transactions?.transactions?.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-xs uppercase tracking-wide text-gray-500">Type</th>
                  <th className="px-4 py-3 text-xs uppercase tracking-wide text-gray-500">Order</th>
                  <th className="px-4 py-3 text-xs uppercase tracking-wide text-gray-500">Method</th>
                  <th className="px-4 py-3 text-xs uppercase tracking-wide text-gray-500">Amount</th>
                  <th className="px-4 py-3 text-xs uppercase tracking-wide text-gray-500">Status</th>
                  <th className="px-4 py-3 text-xs uppercase tracking-wide text-gray-500">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {transactions.transactions.map((tx) => (
                  <tr key={tx.id} className="transition hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${tx.type === "PAYMENT" ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>
                        {tx.type}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-900">{tx.orderNumber}</td>
                    <td className="px-4 py-3 text-gray-700">{tx.method}</td>
                    <td className="px-4 py-3 font-semibold text-gray-900">{formatInr(tx.amount)}</td>
                    <td className="px-4 py-3">
                      <span className="text-xs text-gray-600">{tx.status}</span>
                    </td>
                    <td className="px-4 py-3 text-gray-500 text-xs">
                      {new Date(tx.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Pagination */}
            {transactions.pagination?.totalPages > 1 && (
              <div className="mt-4 flex items-center justify-between">
                <p className="text-xs text-gray-500">
                  Page {transactions.pagination.page} of {transactions.pagination.totalPages} ({transactions.pagination.total} total)
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setTxPage((p) => Math.max(1, p - 1))}
                    disabled={!transactions.pagination.hasPrevPage}
                    className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm disabled:opacity-50"
                  >
                    <ChevronLeft size={14} /> Prev
                  </button>
                  <button
                    type="button"
                    onClick={() => setTxPage((p) => p + 1)}
                    disabled={!transactions.pagination.hasNextPage}
                    className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm disabled:opacity-50"
                  >
                    Next <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <p className="text-sm text-gray-500 text-center py-8">No transactions available for this period.</p>
        )}
      </div>
    </div>
  );
};

export default BillingDashboard;
