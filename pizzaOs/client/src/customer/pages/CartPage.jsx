import { Link } from "react-router-dom";
import { ShoppingBag } from "lucide-react";

import { useCart } from "../hooks/useCart";
import CartItem from "../components/CartItem";
import CartSummary from "../components/CartSummary";

const CartPage = () => {
  const { items, hydrated } = useCart();

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
        <div className="h-8 w-40 animate-pulse rounded-lg bg-[#F6E4D3]" />
        <div className="mt-6 grid gap-4 lg:grid-cols-[2fr_1fr]">
          <div className="space-y-4">
            {Array.from({ length: 2 }).map((_, index) => (
              <div
                key={index}
                className="h-32 animate-pulse rounded-2xl bg-white"
              />
            ))}
          </div>
          <div className="h-48 animate-pulse rounded-2xl bg-white" />
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FDE8E4] text-[#B91C1C]">
          <ShoppingBag size={30} />
        </div>
        <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-[#1F1B16]">
          Your cart is empty
        </h1>
        <p className="mt-2 text-sm leading-6 text-[#6B5B4E]">
          Add pizzas, sides and drinks from the menu to get started.
        </p>
        <Link
          to="/order/menu"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#B91C1C] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#991B1B]"
        >
          Browse the menu
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
      <h1 className="text-3xl font-extrabold tracking-tight text-[#1F1B16] sm:text-4xl">
        Your cart
      </h1>
      <p className="mt-1 text-sm text-[#6B5B4E]">
        Review your items before checkout.
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[2fr_1fr]">
        <div className="space-y-4">
          {items.map((item) => (
            <CartItem key={item.id} item={item} />
          ))}
        </div>
        <CartSummary />
      </div>
    </div>
  );
};

export default CartPage;