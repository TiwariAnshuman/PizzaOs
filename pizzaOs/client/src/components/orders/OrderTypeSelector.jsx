import { ShoppingBag, Truck, UtensilsCrossed } from "lucide-react";

const ORDER_TYPE_OPTIONS = [
  {
    value: "DINE_IN",
    label: "Dine In",
    description: "Eat at the restaurant",
    icon: UtensilsCrossed,
  },
  {
    value: "TAKEAWAY",
    label: "Takeaway",
    description: "Packaged for pickup",
    icon: ShoppingBag,
  },
  {
    value: "DELIVERY",
    label: "Delivery",
    description: "Delivered to the customer",
    icon: Truck,
  },
];

const OrderTypeSelector = ({ value, onChange }) => {
  return (
    <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
      <h2 className="text-base font-bold text-gray-900">Order type</h2>
      <p className="mt-1 text-xs text-gray-500">
        Choose how this order should be fulfilled.
      </p>

      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
        {ORDER_TYPE_OPTIONS.map((option) => {
          const selected = value === option.value;
          const Icon = option.icon;

          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(option.value)}
              className={`flex items-start gap-3 rounded-xl border p-3 text-left transition ${
                selected
                  ? "border-orange-400 bg-orange-50 ring-2 ring-orange-100"
                  : "border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50"
              }`}
            >
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                  selected
                    ? "bg-orange-500 text-white"
                    : "bg-gray-100 text-gray-600"
                }`}
              >
                <Icon size={18} />
              </span>
              <span>
                <span className="block text-sm font-semibold text-gray-900">
                  {option.label}
                </span>
                <span className="mt-0.5 block text-xs text-gray-500">
                  {option.description}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
};

export default OrderTypeSelector;