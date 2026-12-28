import { Search, RotateCcw, X } from "lucide-react";

import {
  ORDER_STATUS_LABELS,
  ORDER_TYPE_LABELS,
} from "../../utils/orderFormat";

const OrderFilters = ({
  searchInput,
  onSearchChange,
  status,
  onStatusChange,
  orderType,
  onOrderTypeChange,
  dateFrom,
  onDateFromChange,
  dateTo,
  onDateToChange,
  sortBy,
  onSortByChange,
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
            placeholder="Search order number, customer or phone..."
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
          aria-label="Filter by status"
          className="rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-orange-500"
        >
          <option value="">All Statuses</option>
          {Object.entries(ORDER_STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>

        <select
          value={orderType}
          onChange={(event) => onOrderTypeChange(event.target.value)}
          aria-label="Filter by order type"
          className="rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-orange-500"
        >
          <option value="">All Types</option>
          {Object.entries(ORDER_TYPE_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>

        <input
          type="date"
          value={dateFrom}
          onChange={(event) => onDateFromChange(event.target.value)}
          aria-label="Orders from date"
          className="rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none transition focus:border-orange-500"
        />

        <input
          type="date"
          value={dateTo}
          onChange={(event) => onDateToChange(event.target.value)}
          aria-label="Orders to date"
          className="rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none transition focus:border-orange-500"
        />

        <select
          value={sortBy}
          onChange={(event) => onSortByChange(event.target.value)}
          aria-label="Sort orders"
          className="rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-orange-500 md:col-span-2 xl:col-span-1"
        >
          <option value="-createdAt">Newest first</option>
          <option value="createdAt">Oldest first</option>
          <option value="-totalAmount">Highest total</option>
          <option value="totalAmount">Lowest total</option>
        </select>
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

export default OrderFilters;