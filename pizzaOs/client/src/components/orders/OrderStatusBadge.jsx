import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_STYLES,
} from "../../utils/orderFormat";

const OrderStatusBadge = ({ status, size = "sm" }) => {
  const style = ORDER_STATUS_STYLES[status] || ORDER_STATUS_STYLES.UNKNOWN;
  const label = ORDER_STATUS_LABELS[status] || status;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-semibold ring-1 ring-inset ${
        size === "md" ? "px-3 py-1 text-sm" : "px-2.5 py-1 text-xs"
      } ${style.classes}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {label}
    </span>
  );
};

export default OrderStatusBadge;