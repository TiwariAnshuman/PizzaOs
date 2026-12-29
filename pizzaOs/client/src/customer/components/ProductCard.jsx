import { Link } from "react-router-dom";

const FOOD_TYPE_LABELS = {
  VEG: "Vegetarian",
  NON_VEG: "Non-vegetarian",
  EGG: "Contains egg",
};

const FOOD_TYPE_STYLES = {
  VEG: "bg-emerald-50 text-emerald-700",
  NON_VEG: "bg-red-50 text-red-700",
  EGG: "bg-amber-50 text-amber-800",
};

const ProductCard = ({ item }) => {
  const categoryName =
    typeof item.categoryId === "string"
      ? item.categoryId
      : item.categoryId?.name || "";

  return (
    <Link
      to={`/order/menu/${item._id}`}
      className="block h-full"
      aria-label={`View details for ${item.name}`}
    >
      <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-[#EAD9C6] bg-white transition hover:border-[#B91C1C]/40 hover:shadow-sm">
        <div className="relative flex h-44 items-center justify-center bg-[#F6E4D3]">
          {item.imageUrl ? (
            <img
              src={item.imageUrl}
              alt={item.name}
              className="h-full w-full object-cover"
              loading="lazy"
            />
          ) : (
            <span
              className="text-5xl"
              role="img"
              aria-label={`${item.name} image not available`}
            >
              🍕
            </span>
          )}
          <span
            className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-bold ${
              FOOD_TYPE_STYLES[item.foodType] || FOOD_TYPE_STYLES.VEG
            }`}
          >
            {FOOD_TYPE_LABELS[item.foodType] || item.foodType}
          </span>
        </div>

        <div className="flex flex-1 flex-col p-4">
          <h2 className="text-base font-bold text-[#1F1B16]">{item.name}</h2>
          <p className="mt-1 line-clamp-2 text-sm leading-5 text-[#6B5B4E]">
            {item.description || "PizzaOS favourite"}
          </p>

          <div className="mt-2 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#8A7A6C]">
              {categoryName || "Menu"}
            </span>
            {item.preparationTime && (
              <span className="text-xs text-[#8A7A6C]">
                {item.preparationTime} min
              </span>
            )}
          </div>

          <div className="mt-auto flex items-center justify-between pt-3">
            <span className="text-base font-bold text-[#B91C1C]">
              {new Intl.NumberFormat("en-IN", {
                style: "currency",
                currency: "INR",
                maximumFractionDigits: 0,
              }).format(Number(item.price) || 0)}
            </span>
            <span className="rounded-full bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700">
              Available
            </span>
          </div>
        </div>
      </article>
    </Link>
  );
};

export default ProductCard;