import { Link } from "react-router-dom";
import { Minus, Plus, Trash2 } from "lucide-react";

import { useCart } from "../hooks/useCart";
import { formatRupees } from "../utils/cartUtils";

const CartItem = ({ item }) => {
  const { updateQuantity, removeItem } = useCart();

  return (
    <div className="flex gap-3 rounded-2xl border border-[#EAD9C6] bg-white p-4">
      <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#F6E4D3]">
        {item.imageUrl ? (
          <img
            src={item.imageUrl}
            alt={item.name}
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="text-3xl" aria-hidden="true">
            🍕
          </span>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-base font-bold text-[#1F1B16]">{item.name}</h3>
          <button
            type="button"
            onClick={() => removeItem(item.id)}
            aria-label={`Remove ${item.name}`}
            className="text-[#8A7A6C] transition hover:text-red-600"
          >
            <Trash2 size={18} />
          </button>
        </div>

        {item.selections.length > 0 && (
          <ul className="mt-1 space-y-0.5 text-xs text-[#6B5B4E]">
            {item.selections.map((selection) => (
              <li key={selection.groupId}>
                <span className="font-semibold">{selection.groupName}:</span>{" "}
                {selection.options.map((option) => option.name).join(", ")}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                updateQuantity(item.id, item.quantity - 1)
              }
              disabled={item.quantity <= 1}
              aria-label="Decrease quantity"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#EAD9C6] bg-[#FFF8EF] text-[#1F1B16] transition hover:border-[#B91C1C] hover:text-[#B91C1C] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Minus size={14} />
            </button>
            <span className="min-w-6 text-center text-sm font-bold text-[#1F1B16]">
              {item.quantity}
            </span>
            <button
              type="button"
              onClick={() =>
                updateQuantity(item.id, item.quantity + 1)
              }
              disabled={item.quantity >= 99}
              aria-label="Increase quantity"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#EAD9C6] bg-[#FFF8EF] text-[#1F1B16] transition hover:border-[#B91C1C] hover:text-[#B91C1C] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus size={14} />
            </button>
          </div>

          <div className="text-right">
            <p className="text-xs text-[#8A7A6C]">
              {formatRupees(item.unitPricePaise / 100)} each
            </p>
            <p className="text-base font-bold text-[#B91C1C]">
              {formatRupees(item.itemTotalPaise / 100)}
            </p>
          </div>
        </div>

        <Link
          to={`/order/menu/${item.productId}`}
          className="mt-2 text-xs font-semibold text-[#B91C1C] hover:underline"
        >
          Edit item
        </Link>
      </div>
    </div>
  );
};

export default CartItem;