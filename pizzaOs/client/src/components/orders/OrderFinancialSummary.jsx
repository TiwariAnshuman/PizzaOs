import { formatInr } from "../../utils/orderFormat";

const OrderFinancialSummary = ({ order }) => {
  const rows = [
    { label: "Subtotal", value: formatInr(order.subtotal) },
    {
      label: "Discount",
      value: `- ${formatInr(order.discountAmount)}`,
      negative: order.discountAmount > 0,
    },
    { label: "Tax", value: formatInr(order.taxAmount) },
    {
      label: "Delivery charge",
      value: formatInr(order.deliveryCharge),
    },
  ];

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <h3 className="text-sm font-semibold text-gray-900">
        Financial summary
      </h3>

      <div className="mt-3 space-y-2">
        {rows.map(({ label, value, negative }) => (
          <div
            key={label}
            className="flex items-center justify-between gap-3 text-sm"
          >
            <span className="text-gray-500">{label}</span>
            <span
              className={`font-medium ${
                negative ? "text-emerald-700" : "text-gray-900"
              }`}
            >
              {value}
            </span>
          </div>
        ))}
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-gray-100 pt-3">
        <span className="text-sm font-semibold text-gray-900">Total</span>
        <span className="text-lg font-bold text-gray-900">
          {formatInr(order.totalAmount)}
        </span>
      </div>
    </div>
  );
};

export default OrderFinancialSummary;