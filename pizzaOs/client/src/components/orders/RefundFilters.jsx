import { Search, RotateCcw, X } from "lucide-react";

import {
  REFUND_STATUS_LABELS,
} from "../../utils/orderFormat";

const RefundFilters = ({
  searchInput,
  onSearchChange,
  status,
  onStatusChange,
  refundType,
  onRefundTypeChange,
  dateFrom,
  onDateFromChange,
  dateTo,
  onDateToChange,
  hasActiveFilters,
  onClearFilters,
}) => {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
        <div className="relative md:col-span-2 xl:col-span-2">
          <Search
            size={18}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />

          <input
            type="text"
            value={searchInput}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search refund number, order or payment..."
            className="w-full rounded-lg border border-gray-200 py-2.5 pl-10 pr-10 text-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
          />

          {searchInput && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <select
          value={status}
          onChange={(event) => onStatusChange(event.target.value)}
          aria-label="Filter by refund status"
          className="rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-orange-500"
        >
          <option value="">All Statuses</option>
          {Object.entries(REFUND_STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>

        <select
          value={refundType}
          onChange={(event) => onRefundTypeChange(event.target.value)}
          aria-label="Filter by refund type"
          className="rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-orange-500"
        >
          <option value="">All Types</option>
          <option value="FULL">Full Refund</option>
          <option value="PARTIAL">Partial Refund</option>
        </select>

        <input
          type="date"
          value={dateFrom}
          onChange={(event) => onDateFromChange(event.target.value)}
          aria-label="Refunds from date"
          className="rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none transition focus:border-orange-500"
        />

        <input
          type="date"
          value={dateTo}
          onChange={(event) => onDateToChange(event.target.value)}
          aria-label="Refunds to date"
          className="rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none transition focus:border-orange-500"
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-gray-500">
          Search updates after a short delay.
        </p>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onClearFilters}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-orange-600 transition hover:text-orange-700"
          >
            <RotateCcw size={14} />
            Clear filters
          </button>
        )}
      </div>
    </div>
  );
};

export default RefundFilters;
