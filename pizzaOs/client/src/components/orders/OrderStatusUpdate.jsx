import { useState } from "react";
import {
  AlertCircle,
  Check,
  Loader2,
  ShieldAlert,
} from "lucide-react";

import orderService from "../../services/orderService";
import {
  CONFIRM_TRANSITIONS,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_STYLES,
  validNextStatuses,
} from "../../utils/orderFormat";
import OrderStatusBadge from "./OrderStatusBadge";

const OrderStatusUpdate = ({ order, canUpdate, onDone, onResync }) => {
  const [selectedStatus, setSelectedStatus] = useState("");
  const [note, setNote] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [pendingStatus, setPendingStatus] = useState("");

  if (!order) return null;

  const currentStatus = order.orderStatus;
  const nextStatuses = validNextStatuses(currentStatus);
  const confirmTarget = pendingStatus || selectedStatus;
  const showConfirm = CONFIRM_TRANSITIONS.includes(confirmTarget);
  const requiresReason = selectedStatus === "CANCELLED";

  const handleSelect = (status) => {
    setSelectedStatus(status);
    setReason("");
    setError("");
    setPendingStatus("");
  };

  const submit = async (target) => {
    if (!target) return;

    setError("");

    if (target === "CANCELLED" && !reason.trim()) {
      setError("A cancellation reason is required before cancelling an order.");
      return;
    }

    setSubmitting(true);

    try {
      const updated = await orderService.updateOrderStatus(order._id, {
        status: target,
        note: note.trim() || undefined,
        cancellationReason:
          target === "CANCELLED" ? reason.trim() : undefined,
      });

      onDone(updated);
    } catch (err) {
      const httpStatus = err.response?.status;

      if (httpStatus === 403) {
        setError(
          "Your role does not have permission to update order status."
        );
      } else if (httpStatus === 409) {
        setError(
          err.response?.data?.message ||
            "This order was changed by someone else. The latest state has been reloaded."
        );
        onResync();
      } else {
        setError(
          err.response?.data?.message ||
            "Unable to update order status. Please try again."
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!selectedStatus) {
      setError("Select a new status to continue.");
      return;
    }

    if (CONFIRM_TRANSITIONS.includes(selectedStatus)) {
      setPendingStatus(selectedStatus);
      return;
    }

    submit(selectedStatus);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-gray-500">Current status</p>
        <OrderStatusBadge status={currentStatus} size="md" />
      </div>

      {!canUpdate ? (
        <div className="flex items-start gap-3 rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm text-gray-600">
          <ShieldAlert size={18} className="mt-0.5 shrink-0 text-gray-400" />
          <p>
            Your role cannot update order status. Managers, admins and
            cashiers can update orders; kitchen updates are handled in the
            kitchen display.
          </p>
        </div>
      ) : nextStatuses.length === 0 ? (
        <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm text-gray-600">
          This order is closed and cannot be updated.
        </div>
      ) : (
        <>
          <div>
            <p className="mb-2 text-sm font-medium text-gray-700">
              Select new status
            </p>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {nextStatuses.map((status) => {
                const selected = selectedStatus === status;
                const style = ORDER_STATUS_STYLES[status] || ORDER_STATUS_STYLES.UNKNOWN;

                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => handleSelect(status)}
                    aria-pressed={selected}
                    className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-semibold transition ${
                      selected
                        ? "border-orange-400 bg-orange-50 text-orange-800 ring-2 ring-orange-100"
                        : "border-gray-200 bg-white text-gray-700 hover:border-gray-300 hover:bg-gray-50"
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${style.dot}`}
                    />
                    {ORDER_STATUS_LABELS[status] || status}
                  </button>
                );
              })}
            </div>
          </div>

          {requiresReason && (
            <div>
              <label
                htmlFor="cancellation-reason"
                className="mb-2 block text-sm font-medium text-gray-700"
              >
                Cancellation reason *
              </label>
              <textarea
                id="cancellation-reason"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                rows={3}
                maxLength={500}
                required
                placeholder="Explain why this order is being cancelled"
                className="w-full resize-y rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
              />
              <p className="mt-1.5 text-xs text-gray-400">
                This reason is recorded in the order's status history.
              </p>
            </div>
          )}

          <div>
            <label
              htmlFor="status-note"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              Note (optional)
            </label>
            <input
              id="status-note"
              type="text"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              maxLength={500}
              placeholder="Add a note to this status change"
              className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
            >
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              <p>{error}</p>
            </div>
          )}

          {showConfirm ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
              <p className="text-sm font-semibold text-amber-900">
                Confirm status change
              </p>
              <p className="mt-1 text-sm text-amber-800">
                Mark this order as{" "}
                <strong className="font-semibold">
                  {ORDER_STATUS_LABELS[confirmTarget] || confirmTarget}
                </strong>
                ?{" "}
                {confirmTarget === "CANCELLED"
                  ? "A cancellation reason is required."
                  : "This action cannot be undone."}
              </p>

              <div className="mt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPendingStatus("")}
                  disabled={submitting}
                  className="rounded-lg border border-amber-300 bg-white px-4 py-2 text-sm font-semibold text-amber-900 transition hover:bg-amber-100 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={() => submit(confirmTarget)}
                  disabled={
                    submitting ||
                    (confirmTarget === "CANCELLED" && !reason.trim())
                  }
                  className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      Updating...
                    </>
                  ) : (
                    <>
                      <Check size={16} />
                      Confirm
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : (
            <button
              type="submit"
              disabled={submitting || !selectedStatus}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-orange-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  Updating...
                </>
              ) : (
                <>
                  <Check size={17} />
                  Update to{" "}
                  {ORDER_STATUS_LABELS[selectedStatus] || "selected status"}
                </>
              )}
            </button>
          )}
        </>
      )}
    </form>
  );
};

export default OrderStatusUpdate;