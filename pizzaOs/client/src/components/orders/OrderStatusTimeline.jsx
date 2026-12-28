import { Check, X } from "lucide-react";

import { formatDateTime, ORDER_STATUS_LABELS } from "../../utils/orderFormat";

const WORKFLOW = ["PENDING", "CONFIRMED", "PREPARING", "READY", "COMPLETED"];

const findEntry = (history, status) =>
  (history || []).find((entry) => entry.toStatus === status);

const OrderStatusTimeline = ({ statusHistory = [], currentStatus }) => {
  const cancelledEntry = findEntry(statusHistory, "CANCELLED");
  const currentIndex = WORKFLOW.indexOf(currentStatus);

  return (
    <div className="space-y-4">
      <ol className="relative space-y-4">
        {WORKFLOW.map((status, index) => {
          const entry = findEntry(statusHistory, status);
          const isCompleted =
            cancelledEntry == null &&
            currentIndex >= 0 &&
            index <= currentIndex &&
            entry != null;
          const isCurrent =
            cancelledEntry == null && status === currentStatus && entry != null;
          const isFuture = !isCompleted && !isCurrent;

          return (
            <li key={status} className="relative flex gap-3">
              <div className="flex flex-col items-center">
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-semibold transition ${
                    isCompleted || isCurrent
                      ? "border-emerald-500 bg-emerald-500 text-white"
                      : "border-gray-200 bg-white text-gray-400"
                  }`}
                >
                  {isCompleted ? <Check size={16} /> : index + 1}
                </span>
                {index < WORKFLOW.length - 1 && (
                  <span
                    className={`mt-1 h-8 w-0.5 ${
                      isCompleted ? "bg-emerald-500" : "bg-gray-200"
                    }`}
                  />
                )}
              </div>

              <div className="min-w-0 flex-1 pb-2">
                <div className="flex flex-wrap items-center gap-2">
                  <p
                    className={`text-sm font-semibold ${
                      isCurrent
                        ? "text-emerald-700"
                        : isCompleted
                          ? "text-gray-900"
                          : "text-gray-400"
                    }`}
                  >
                    {ORDER_STATUS_LABELS[status] || status}
                  </p>
                  {isCurrent && (
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-700">
                      Current
                    </span>
                  )}
                </div>

                {entry ? (
                  <p className="mt-1 text-xs text-gray-500">
                    {formatDateTime(entry.timestamp)}
                    {entry.changedBy?.name
                      ? ` · ${entry.changedBy.name}`
                      : entry.changedBy
                        ? ` · ${String(entry.changedBy).slice(0, 8)}…`
                        : ""}
                  </p>
                ) : (
                  <p className="mt-1 text-xs text-gray-400">
                    {isFuture ? "Not yet reached" : "—"}
                  </p>
                )}

                {entry?.note && (
                  <p className="mt-1 text-xs italic text-gray-500">
                    “{entry.note}”
                  </p>
                )}
                {entry?.cancellationReason && (
                  <p className="mt-1 text-xs text-red-600">
                    Reason: {entry.cancellationReason}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      {cancelledEntry && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-red-500 text-white">
              <X size={16} />
            </span>
            <div>
              <p className="text-sm font-semibold text-red-700">Cancelled</p>
              <p className="text-xs text-red-600">
                {formatDateTime(cancelledEntry.timestamp)}
                {cancelledEntry.changedBy?.name
                  ? ` · ${cancelledEntry.changedBy.name}`
                  : ""}
              </p>
            </div>
          </div>
          {cancelledEntry.cancellationReason && (
            <p className="mt-2 text-xs text-red-600">
              Reason: {cancelledEntry.cancellationReason}
            </p>
          )}
          {cancelledEntry.note && (
            <p className="mt-1 text-xs italic text-red-600">
              “{cancelledEntry.note}”
            </p>
          )}
        </div>
      )}
    </div>
  );
};

export default OrderStatusTimeline;