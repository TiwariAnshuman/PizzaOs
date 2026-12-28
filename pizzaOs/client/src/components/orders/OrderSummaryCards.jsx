import {
  CheckCircle2,
  ChefHat,
  Clock,
  ReceiptText,
  ShoppingBag,
  XCircle,
} from "lucide-react";

const OrderSummaryCards = ({ summary, readyCount, loading }) => {
  const cards = [
    {
      key: "total",
      label: "Total orders",
      value: summary?.total ?? 0,
      icon: ReceiptText,
      className: "bg-orange-50 text-orange-600",
    },
    {
      key: "pending",
      label: "Pending",
      value: summary?.pending ?? 0,
      icon: Clock,
      className: "bg-amber-50 text-amber-600",
    },
    {
      key: "preparing",
      label: "Preparing",
      value: summary?.preparing ?? 0,
      icon: ChefHat,
      className: "bg-indigo-50 text-indigo-600",
    },
    {
      key: "ready",
      label: "Ready",
      value: readyCount ?? 0,
      icon: ShoppingBag,
      className: "bg-emerald-50 text-emerald-600",
    },
    {
      key: "completed",
      label: "Completed",
      value: summary?.completed ?? 0,
      icon: CheckCircle2,
      className: "bg-teal-50 text-teal-600",
    },
    {
      key: "cancelled",
      label: "Cancelled",
      value: summary?.cancelled ?? 0,
      icon: XCircle,
      className: "bg-rose-50 text-rose-600",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
      {cards.map(({ key, label, value, icon: Icon, className }) => (
        <div
          key={key}
          className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-gray-500">{label}</p>
            <div
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${className}`}
            >
              <Icon size={16} />
            </div>
          </div>
          <p className="mt-2 text-2xl font-bold text-gray-900">
            {loading ? "—" : value}
          </p>
        </div>
      ))}
    </div>
  );
};

export default OrderSummaryCards;