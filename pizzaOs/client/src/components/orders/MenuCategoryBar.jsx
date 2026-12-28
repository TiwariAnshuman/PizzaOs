const MenuCategoryBar = ({ categories, selectedCategory, onSelect, counts }) => {
  const categoriesWithItems = categories.filter((category) => {
    const count = counts?.[String(category._id)] ?? 0;
    return count > 0;
  });

  const totalCount = (categories || []).reduce(
    (sum, category) => sum + (counts?.[String(category._id)] || 0),
    0
  );

  return (
    <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
      <button
        type="button"
        onClick={() => onSelect("all")}
        aria-pressed={selectedCategory === "all"}
        className={`shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition ${
          selectedCategory === "all"
            ? "bg-orange-500 text-white shadow-sm hover:bg-orange-600"
            : "border border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
        }`}
      >
        All categories
        <span className="ml-1.5 text-xs opacity-70">({totalCount})</span>
      </button>

      {categoriesWithItems.map((category) => {
        const selected = selectedCategory === String(category._id);

        return (
          <button
            key={category._id}
            type="button"
            onClick={() => onSelect(String(category._id))}
            aria-pressed={selected}
            className={`shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition ${
              selected
                ? "bg-orange-500 text-white shadow-sm hover:bg-orange-600"
                : "border border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
            }`}
          >
            {category.name}
            <span className="ml-1.5 text-xs opacity-70">
              ({counts?.[String(category._id)] || 0})
            </span>
          </button>
        );
      })}
    </div>
  );
};

export default MenuCategoryBar;