import { useMemo, useState } from "react";
import {
  AlertCircle,
  RefreshCw,
  Search,
  ShoppingBag,
  X,
} from "lucide-react";

import MenuCategoryBar from "./MenuCategoryBar";
import MenuItemCard from "./MenuItemCard";

const MenuBrowser = ({
  items,
  categories,
  loading,
  error,
  onRetry,
  onAdd,
  onCustomize,
}) => {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [availableOnly, setAvailableOnly] = useState(true);

  const counts = useMemo(() => {
    const next = {};

    (items || []).forEach((item) => {
      const categoryId = String(item.categoryId?._id || item.categoryId || "");
      next[categoryId] = (next[categoryId] || 0) + 1;
    });

    return next;
  }, [items]);

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();

    return (items || []).filter((item) => {
      if (availableOnly && (item.isAvailable === false || item.isActive === false)) {
        return false;
      }

      if (
        selectedCategory !== "all" &&
        String(item.categoryId?._id || item.categoryId) !== selectedCategory
      ) {
        return false;
      }

      if (!query) return true;

      return `${item.name || ""} ${item.description || ""}`
        .toLowerCase()
        .includes(query);
    });
  }, [items, selectedCategory, search, availableOnly]);

  const hasFilters =
    search.trim() !== "" || selectedCategory !== "all" || !availableOnly;

  const query = search.trim().toLowerCase();

  const categoryMatches = (item) =>
    selectedCategory === "all" ||
    String(item.categoryId?._id || item.categoryId) === selectedCategory;

  const searchMatches = (item) =>
    !query ||
    `${item.name || ""} ${item.description || ""}`
      .toLowerCase()
      .includes(query);

  const hasUnavailableMatches = (items || []).some(
    (item) =>
      (item.isAvailable === false || item.isActive === false) &&
      categoryMatches(item) &&
      searchMatches(item)
  );

  const emptyTitle =
    items.length === 0
      ? "No menu items yet"
      : availableOnly && hasUnavailableMatches
        ? "No available items match this view"
        : "No items match your filters";

  const emptyMessage =
    items.length === 0
      ? "Menu items will appear here once they are added and available."
      : availableOnly && hasUnavailableMatches
        ? "Switch off “Available only” to view unavailable items, or adjust your search and category."
        : "Try a different search term or category.";

  const clearFilters = () => {
    setSearch("");
    setSelectedCategory("all");
    setAvailableOnly(true);
  };

  if (loading) {
    return (
      <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="h-9 w-56 animate-pulse rounded-lg bg-gray-100" />
        <div className="mt-4 flex gap-2 overflow-hidden">
          {Array.from({ length: 5 }).map((_, index) => (
            <div
              key={index}
              className="h-9 w-28 shrink-0 animate-pulse rounded-full bg-gray-100"
            />
          ))}
        </div>
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="h-72 animate-pulse rounded-xl bg-gray-100"
            />
          ))}
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="rounded-xl border border-red-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col items-center text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-500">
            <AlertCircle size={28} />
          </div>
          <h2 className="text-lg font-semibold text-gray-900">
            Unable to load the menu
          </h2>
          <p className="mt-2 max-w-md text-sm leading-6 text-gray-500">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600"
          >
            <RefreshCw size={16} />
            Try again
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="relative w-full xl:max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search menu items..."
            aria-label="Search menu items"
            className="w-full rounded-lg border border-gray-200 py-2.5 pl-10 pr-10 text-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <label className="inline-flex items-center gap-2 self-start text-sm font-medium text-gray-700 xl:self-auto">
          <input
            type="checkbox"
            checked={availableOnly}
            onChange={(event) => setAvailableOnly(event.target.checked)}
            className="h-4 w-4 rounded border-gray-300 text-orange-500 focus:ring-orange-500"
          />
          Available only
        </label>
      </div>

      <div className="mt-4">
        <MenuCategoryBar
          categories={categories || []}
          selectedCategory={selectedCategory}
          onSelect={setSelectedCategory}
          counts={counts}
        />
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <p className="text-xs text-gray-500">
          {filteredItems.length} {filteredItems.length === 1 ? "item" : "items"}
          {availableOnly ? " available" : ""}
        </p>

        {hasFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="text-xs font-semibold text-orange-600 transition hover:text-orange-700"
          >
            Clear filters
          </button>
        )}
      </div>

      {filteredItems.length === 0 ? (
        <div className="mt-4 flex flex-col items-center rounded-xl border border-dashed border-gray-200 px-6 py-14 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gray-100 text-gray-500">
            <ShoppingBag size={30} />
          </div>
          <h3 className="text-lg font-semibold text-gray-900">
          {emptyTitle}
        </h3>
          <p className="mt-2 max-w-sm text-sm leading-6 text-gray-500">
            {emptyMessage}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
              >
                Clear filters
              </button>
            )}
            {items.length === 0 && (
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-orange-600"
              >
                <RefreshCw size={16} />
                Refresh menu
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filteredItems.map((item) => (
            <MenuItemCard
              key={item._id}
              item={item}
              onAdd={onAdd}
              onCustomize={onCustomize}
            />
          ))}
        </div>
      )}
    </section>
  );
};

export default MenuBrowser;