import {
  ORDER_STATUS_LABELS,
  formatDateTime,
} from "../../utils/orderFormat";
import OrderStatusBadge from "./OrderStatusBadge";

const truncateActor = (id) => {
  if (!id) return "Unknown staff";

  const value = String(id);

  return value.length > 10
    ? `Staff #${value.slice(-6)}`
    : `Staff #${value}`;
};

const StatusHistoryList = ({ history }) => {
  const entries = Array.isArray(history) ? history : [];

  if (entries.length === 0) {
    return (
      <p className="text-sm text-gray-500">
        No status history has been recorded yet.
      </p>
    );
  }

  return (
    <ol className="relative space-y-4 border-l border-gray-200 pl-5">
      {entries.map((entry, index) => (
        <li key={entry._id || index} className="relative">
          <span
            className={`absolute -left-[27px] top-1.5 h-3 w-3 rounded-full border-2 border-white ${
              entry.toStatus === "CANCELLED"
                ? "bg-rose-500"
                : entry.toStatus === "COMPLETED"
                  ? "bg-teal-500"
                  : "bg-orange-500"
            }`}
          />

          <div className="rounded-lg border border-gray-100 bg-gray-50/60 p-3">
            <div className="flex flex-wrap items-center gap-2">
              <OrderStatusBadge status={entry.toStatus} />

              {entry.fromStatus && (
                <span className="text-xs text-gray-500">
                  from{" "}
                  {ORDER_STATUS_LABELS[entry.fromStatus] ||
                    entry.fromStatus}
                </span>
              )}
            </div>

            <p className="mt-2 text-xs text-gray-500">
              {formatDateTime(entry.timestamp)}
            </p>

            <p
              className="mt-1 text-xs text-gray-600"
              title={String(entry.changedBy || "")}
            >
              {truncateActor(entry.changedBy)}
            </p>

            {(entry.note || entry.cancellationReason) && (
              <p className="mt-2 rounded-md bg-white px-2.5 py-2 text-xs text-gray-600 ring-1 ring-inset ring-gray-100">
                {entry.cancellationReason
                  ? `Reason: ${entry.cancellationReason}`
                  : `Note: ${entry.note}`}
              </p>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
};

export default StatusHistoryList;