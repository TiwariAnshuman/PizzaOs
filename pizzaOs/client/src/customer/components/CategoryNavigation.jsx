const CategoryNavigation = ({ categories, activeId, onSelect }) => {
  return (
    <div className="flex gap-2 overflow-x-auto pb-2">
      {categories.map((category) => {
        const isActive = category.id === activeId;

        return (
          <button
            key={category.id}
            type="button"
            onClick={() => onSelect(category.id)}
            aria-pressed={isActive}
            className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition ${
              isActive
                ? "border-[#B91C1C] bg-[#B91C1C] text-white"
                : "border-[#EAD9C6] bg-white text-[#4B4038] hover:border-[#B91C1C] hover:text-[#B91C1C]"
            }`}
          >
            {category.name}
          </button>
        );
      })}
    </div>
  );
};

export default CategoryNavigation;