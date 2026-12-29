import { useState } from "react";
import { ShoppingCart, Check } from "lucide-react";

import { useCart } from "../hooks/useCart";

const AddToCartButton = ({ product, selections, quantity, disabled }) => {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);

  const handleAdd = () => {
    if (disabled) return;
    addItem(product, selections, quantity);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1800);
  };

  return (
    <button
      type="button"
      onClick={handleAdd}
      disabled={disabled}
      className={`flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-semibold text-white transition ${
        added
          ? "bg-emerald-600"
          : "bg-[#B91C1C] hover:bg-[#991B1B]"
      } disabled:cursor-not-allowed disabled:opacity-50`}
    >
      {added ? (
        <>
          <Check size={18} />
          Added to cart
        </>
      ) : (
        <>
          <ShoppingCart size={18} />
          Add to cart
        </>
      )}
    </button>
  );
};

export default AddToCartButton;