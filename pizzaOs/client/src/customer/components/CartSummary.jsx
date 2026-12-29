import { Link } from "react-router-dom";
import { Trash2 } from "lucide-react";

import { useCart } from "../hooks/useCart";
import { formatRupees } from "../utils/cartUtils";

const CartSummary = () => {
  const { subtotalPaise, itemCount, clearCart } = useCart();

  return (
    <div className="rounded-2xl border border-[#EAD9C6] bg-white p-5">
      <h2 className="text-lg font-bold text-[#1F1B16]">Order summary</h2>

      <div className="mt-4 space-y-2 text-sm">
        <div className="flex items-center justify-between text-[#4B4038]">
          <span>Items</span>
          <span className="font-semibold">{itemCount}</span>
        </div>
        <div className="flex items-center justify-between text-[#4B4038]">
          <span>Subtotal</span>
          <span className="font-semibold">
            {formatRupees(subtotalPaise / 100)}
          </span>
        </div>
      </div>

      <div className="mt-4 border-t border-[#EAD9C6] pt-4">
        <div className="flex items-center justify-between text-lg font-extrabold text-[#1F1B16]">
          <span>Estimated total</span>
          <span className="text-[#B91C1C]">
            {formatRupees(subtotalPaise / 100)}
          </span>
        </div>
        <p className="mt-2 text-xs text-[#8A7A6C]">
          Taxes, delivery charges and final totals are confirmed at checkout.
        </p>
      </div>

      {itemCount > 0 ? (
        <Link
          to="/order/checkout"
          className="mt-5 block w-full rounded-xl bg-[#B91C1C] px-5 py-3 text-center text-sm font-semibold text-white transition hover:bg-[#991B1B]"
        >
          Proceed to checkout
        </Link>
      ) : (
        <button
          type="button"
          disabled
          className="mt-5 w-full rounded-xl bg-[#B91C1C] px-5 py-3 text-sm font-semibold text-white opacity-50"
        >
          Proceed to checkout
        </button>
      )}

      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <Link
          to="/order/menu"
          className="flex-1 rounded-xl border border-[#EAD9C6] bg-[#FFF8EF] px-4 py-2.5 text-center text-sm font-semibold text-[#1F1B16] transition hover:border-[#B91C1C] hover:text-[#B91C1C]"
        >
          Continue shopping
        </Link>
        <button
          type="button"
          onClick={clearCart}
          className="flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-100"
        >
          <Trash2 size={16} />
          Clear cart
        </button>
      </div>
    </div>
  );
};

export default CartSummary;