import { useState } from "react";
import { Ban, Image as ImageIcon, Plus } from "lucide-react";

import { rupeesToPaise } from "../../utils/orderPricing";
import { formatInr } from "../../utils/orderFormat";

const MenuItemCard = ({ item, onAdd, onCustomize }) => {
  const [imageFailed, setImageFailed] = useState(false);

  const available = item.isAvailable !== false && item.isActive !== false;
  const customizable = (item.customizationGroups || []).some(
    (group) => group.isActive !== false && (group.options || []).length > 0
  );

  const price = formatInr(rupeesToPaise(item.price));

  const handlePrimaryAction = () => {
    if (!available) return;

    if (customizable) {
      onCustomize?.(item);
    } else {
      onAdd?.(item, {
        customizations: [],
        specialInstructions: "",
      });
    }
  };

  const actionLabel = !available
    ? "Unavailable"
    : customizable
      ? "Customize"
      : "Add";

  return (
    <article
      className={`flex flex-col overflow-hidden rounded-xl border bg-white shadow-sm transition ${
        available
          ? "border-gray-200 hover:border-orange-200 hover:shadow-md"
          : "border-gray-200 saturate-50"
      }`}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-gray-100">
        {item.imageUrl && !imageFailed ? (
          <img
            src={item.imageUrl}
            alt={item.name}
            className="h-full w-full object-cover"
            loading="lazy"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-gray-400">
            <ImageIcon size={32} />
          </div>
        )}

        {!available && (
          <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-gray-900/80 px-2.5 py-1 text-xs font-semibold text-white">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
            Unavailable
          </span>
        )}

        {item.foodType && (
          <span className="absolute right-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-gray-700">
            {item.foodType === "NON_VEG"
              ? "Non-veg"
              : item.foodType === "EGG"
                ? "Egg"
                : "Veg"}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="text-sm font-semibold text-gray-900">{item.name}</h3>

        {item.description && (
          <p className="mt-1 line-clamp-2 text-xs leading-5 text-gray-500">
            {item.description}
          </p>
        )}

        <div className="mt-auto flex items-end justify-between gap-3 pt-3">
          <p className="text-base font-bold text-gray-900">{price}</p>

          <button
            type="button"
            onClick={handlePrimaryAction}
            disabled={!available}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
              available
                ? "bg-orange-500 text-white hover:bg-orange-600"
                : "cursor-not-allowed bg-gray-100 text-gray-400"
            }`}
          >
            {available && <Plus size={14} />}
            {actionLabel}
          </button>
        </div>

        {!available && (
          <p className="mt-2 flex items-center gap-1.5 text-xs text-amber-700">
            <Ban size={13} />
            This item is currently unavailable.
          </p>
        )}
      </div>
    </article>
  );
};

export default MenuItemCard;