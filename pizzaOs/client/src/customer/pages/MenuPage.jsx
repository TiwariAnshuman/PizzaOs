import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  RefreshCw,
  Search,
  X,
} from "lucide-react";

import CategoryNavigation from "../components/CategoryNavigation";
import ProductCard from "../components/ProductCard";
import customerMenuService from "../services/customerMenuService";

const MenuPage = () => {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [activeCategoryId, setActiveCategoryId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const requestRef = useRef(0);

  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchInput), 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadMenu = useCallback(async () => {
    const requestId = ++requestRef.current;
    setLoading(true);
    setError("");

    try {
      const data = await customerMenuService.getMenu({
        page,
        limit: 24,
        search: search || undefined,
        category: activeCategoryId || undefined,
      });

      if (requestId !== requestRef.current) return;

      setItems(data.items || []);
      setCategories(data.categories || []);
      setPagination(data.pagination || null);
    } catch (err) {
      if (requestId !== requestRef.current) return;
      setError(
        err.response?.data?.message ||
          "Unable to load the menu. Please try again."
      );
      setItems([]);
      setCategories([]);
      setPagination(null);
    } finally {
      if (requestId === requestRef.current) setLoading(false);
    }
  }, [page, search, activeCategoryId]);

  useEffect(() => {
    loadMenu();
    return () => {
      requestRef.current += 1;
    };
  }, [loadMenu]);

  useEffect(() => {
    setPage(1);
  }, [activeCategoryId, search]);

  const categoryOptions = [
    { id: "all", name: "All" },
    ...categories.map((category) => ({
      id: category._id,
      name: category.name,
    })),
  ];

  const selectCategory = (id) => {
    setActiveCategoryId(id === "all" ? "" : id);
    setPage(1);
  };

  const clearFilters = () => {
    setSearchInput("");
    setSearch("");
    setActiveCategoryId("");
    setPage(1);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
      <div className="flex flex-col gap-2">
        <p className="text-xs font-bold uppercase tracking-widest text-[#B91C1C]">
          Menu
        </p>
        <h1 className="text-3xl font-extrabold tracking-tight text-[#1F1B16] sm:text-4xl">
          Our menu
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-[#4B4038] sm:text-base">
          Browse pizzas, sides, beverages and desserts. Choose an item to start
          your order.
        </p>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <CategoryNavigation
          categories={categoryOptions}
          activeId={activeCategoryId || "all"}
          onSelect={selectCategory}
        />

        <div className="relative w-full sm:w-72">
          <Search
            size={17}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8A7A6C]"
          />
          <input
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search the menu"
            aria-label="Search the menu"
            className="w-full rounded-xl border border-[#EAD9C6] bg-white py-2.5 pl-10 pr-10 text-sm text-[#1F1B16] outline-none transition focus:border-[#B91C1C] focus:ring-2 focus:ring-[#B91C1C]/15"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => setSearchInput("")}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-[#8A7A6C] transition hover:bg-[#F6E4D3] hover:text-[#1F1B16]"
            >
              <X size={15} />
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="h-72 animate-pulse rounded-2xl bg-white"
            />
          ))}
        </div>
      ) : error ? (
        <div className="mt-6 flex flex-col items-center rounded-2xl border border-red-200 bg-red-50 p-8 text-center">
          <AlertCircle className="text-red-500" size={34} />
          <p className="mt-3 font-semibold text-[#7F1D1D]">
            Unable to load the menu
          </p>
          <p className="mt-1 max-w-md text-sm text-red-700">{error}</p>
          <button
            type="button"
            onClick={loadMenu}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700"
          >
            <RefreshCw size={16} />
            Try again
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="mt-6 flex flex-col items-center rounded-2xl border border-dashed border-[#EAD9C6] bg-white px-6 py-14 text-center">
          <p className="font-semibold text-[#1F1B16]">
            No menu items found
          </p>
          <p className="mt-1 text-sm text-[#6B5B4E]">
            Try a different search or category.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-4 rounded-lg border border-[#EAD9C6] bg-[#FFF8EF] px-4 py-2 text-sm font-semibold text-[#1F1B16] transition hover:border-[#B91C1C] hover:text-[#B91C1C]"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <ProductCard key={item._id} item={item} />
            ))}
          </div>

          {pagination && pagination.totalPages > 1 && (
            <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-between">
              <p className="text-sm text-[#6B5B4E]">
                Page {pagination.page} of {pagination.totalPages} ·{" "}
                {pagination.total} items
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPage((value) => Math.max(1, value - 1))}
                  disabled={!pagination.hasPrevPage}
                  className="rounded-lg border border-[#EAD9C6] bg-white px-4 py-2 text-sm font-semibold text-[#1F1B16] transition hover:border-[#B91C1C] hover:text-[#B91C1C] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setPage((value) =>
                      Math.min(pagination.totalPages, value + 1)
                    )
                  }
                  disabled={!pagination.hasNextPage}
                  className="rounded-lg border border-[#EAD9C6] bg-white px-4 py-2 text-sm font-semibold text-[#1F1B16] transition hover:border-[#B91C1C] hover:text-[#B91C1C] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {search || activeCategoryId ? (
        <button
          type="button"
          onClick={clearFilters}
          className="mt-4 text-sm font-semibold text-[#B91C1C] hover:underline"
        >
          Clear all filters
        </button>
      ) : null}
    </div>
  );
};

export default MenuPage;