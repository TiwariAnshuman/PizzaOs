import {
  AlertCircle,
  FilterX,
  Eye,
  SearchX,
  Clock,
} from "lucide-react";

import {
  REFUND_TYPE_LABELS,
  REFUND_STATUS_LABELS,
  REFUND_STATUS_STYLES,
  formatInr,
  formatDateTime,
} from "../../utils/orderFormat";

const RefundTableSkeleton = ({ rows = 5 }) => (
  <>
    {Array.from({ length: rows }).map((_, index) => (
      <tr key={index} className="animate-pulse">
        <td className="px-5 py-4">
          <div className="space-y-2">
            <div className="h-3.5 w-28 rounded bg-gray-200" />
            <div className="h-3 w-36 rounded bg-gray-100" />
          </div>
        </td>
        <td className="px-5 py-4">
          <div className="space-y-2">
            <div className="h-3.5 w-28 rounded bg-gray-200" />
            <div className="h-3 w-24 rounded bg-gray-100" />
          </div>
        </td>
        <td className="px-5 py-4">
          <div className="h-6 w-20 rounded-full bg-gray-200" />
        </td>
        <td className="px-5 py-4">
          <div className="h-3.5 w-24 rounded bg-gray-200" />
        </td>
        <td className="px-5 py-4">
          <div className="h-3.5 w-20 rounded bg-gray-200" />
        </td>
        <td className="px-5 py-4">
          <div className="h-3.5 w-20 rounded bg-gray-200" />
        </td>
      </tr>
    ))}
  </>
);

const EmptyState = ({ hasActiveFilters, onClearFilters }) => (
  <div className="flex flex-col items-center px-6 py-14 text-center">
    <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gray-100 text-gray-500">
      {hasActiveFilters ? <SearchX size={30} /> : <Clock size={30} />}
    </div>

    <h3 className="text-lg font-semibold text-gray-900">
      {hasActiveFilters ? "No refunds match your filters" : "No refunds yet"}
    </h3>

    <p className="mt-2 max-w-sm text-sm leading-6 text-gray-500">
      {hasActiveFilters
        ? "Try adjusting your search, status, refund type or date range to see more refunds."
        : "Refunds processed in your restaurant will appear in this list."}
    </p>

    {hasActiveFilters && (
      <button
        type="button"
        onClick={onClearFilters}
        className="mt-5 inline-flex items-center gap-2 rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
      >
        <FilterX size={16} />
        Clear filters
      </button>
    )}
  </div>
);

const RefundTable = ({
  refunds,
  loading,
  error,
  pagination,
  page,
  hasActiveFilters,
  onPageChange,
  onOpen,
  onRetry,
  onClearFilters,
}) => {
  const limit = pagination.limit ?? 10;
  const total = pagination.total ?? 0;
  const totalPages = pagination.totalPages ?? 1;
  const start = total === 0 ? 0 : (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);

  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
      <div className="flex flex-col gap-1 border-b border-gray-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-semibold text-gray-900">Refunds list</h2>
          <p className="mt-1 text-xs text-gray-500">
            {total} refunds
            {totalPages > 1 ? ` · page ${page} of ${totalPages}` : ""}
          </p>
        </div>

        <p className="text-xs text-gray-500">
          {loading ? "Loading..." : `Showing ${start}–${end} of ${total}`}
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[1000px] text-left">
          <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
            <tr>
              <th className="px-5 py-4 font-semibold">Refund</th>
              <th className="px-5 py-4 font-semibold">Order</th>
              <th className="px-5 py-4 font-semibold">Payment</th>
              <th className="px-5 py-4 font-semibold">Type</th>
              <th className="px-5 py-4 font-semibold">Amount</th>
              <th className="px-5 py-4 font-semibold">Status</th>
              <th className="px-5 py-4 font-semibold">Initiated By</th>
              <th className="px-5 py-4 text-right font-semibold">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-100">
            {loading ? (
              <RefundTableSkeleton rows={5} />
            ) : error ? (
              <tr>
                <td colSpan="8" className="px-5 py-12 text-center">
                  <AlertCircle
                    className="mx-auto mb-3 text-red-400"
                    size={32}
                  />
                  <p className="font-medium text-gray-700">
                    Unable to load refunds
                  </p>
                  <p className="mt-1 text-sm text-gray-500">{error}</p>
                  <button
                    type="button"
                    onClick={onRetry}
                    className="mt-4 rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
                  >
                    Try again
                  </button>
                </td>
              </tr>
            ) : refunds.length === 0 ? (
              <tr>
                <td colSpan="8" className="px-5 py-2">
                  <EmptyState
                    hasActiveFilters={hasActiveFilters}
                    onClearFilters={onClearFilters}
                  />
                </td>
              </tr>
            ) : (
              refunds.map((refund) => {
                const typeStyle =
                  REFUND_TYPE_LABELS[refund.refundType] || refund.refundType;
                const statusStyle =
                  REFUND_STATUS_STYLES[refund.status] ||
                  REFUND_STATUS_STYLES.UNKNOWN;
                const statusLabel =
                  REFUND_STATUS_LABELS[refund.status] || refund.status;

                return (
                  <tr
                    key={refund._id}
                    className="transition hover:bg-gray-50"
                  >
                    <td className="px-5 py-4">
                      <p className="font-medium text-gray-900">
                        {refund.refundNumber}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        {formatDateTime(refund.createdAt)}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <p className="text-sm font-medium text-gray-900">
                        {refund.orderId?.orderNumber || "—"}
                      </p>
                      <p className="text-xs text-gray-500">
                        {refund.orderId?.orderType || "—"}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <p className="text-sm font-medium text-gray-900">
                        {refund.paymentId?._id?.toString().slice(-6) || "—"}
                      </p>
                      <p className="text-xs text-gray-500">
                        {refund.paymentId?.method || "—"}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${typeStyle}`}
                      >
                        {typeStyle}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-sm font-semibold text-gray-900">
                      {formatInr(refund.amount)}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${statusStyle.classes}`}
                      >
                        {statusLabel}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <p className="text-sm text-gray-900">
                        {refund.initiatedBy?.name || "—"}
                      </p>
                      <p className="text-xs text-gray-500">
                        {refund.initiatedBy?.email || "—"}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => onOpen(refund)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-600 transition hover:border-teal-200 hover:bg-teal-50 hover:text-teal-600"
                        aria-label={`View refund ${refund.refundNumber}`}
                      >
                        <Eye size={14} />
                        View
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {!loading && !error && refunds.length > 0 && (
        <div className="flex flex-col gap-3 border-t border-gray-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-gray-500">
            Page {page} of {totalPages}
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => onPageChange(page - 1)}
              className="rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>

            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() => onPageChange(page + 1)}
              className="rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default RefundTable;
