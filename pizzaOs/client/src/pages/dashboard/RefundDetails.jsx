import { useCallback, useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Loader2,
  RefreshCw,
  XCircle,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import Toast from "../../components/common/Toast";
import billingService from "../../services/billingService";
import {
  REFUND_TYPE_LABELS,
  REFUND_STATUS_LABELS,
  REFUND_STATUS_STYLES,
  formatInr,
  formatDateTime,
  canUpdateStatusRole,
} from "../../utils/orderFormat";

const RefundDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [refund, setRefund] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [processing, setProcessing] = useState(false);
  const [processingStatus, setProcessingStatus] = useState("");
  const [processError, setProcessError] = useState("");

  const canManage = canUpdateStatusRole(user?.role);

  const fetchRefund = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await billingService.getRefund(id);
      setRefund(data);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load refund. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchRefund();
  }, [fetchRefund]);

  const handleProcess = async (status) => {
    setProcessing(true);
    setProcessingStatus(status);
    setProcessError("");
    try {
      const updated = await billingService.processRefund(id, {
        status,
        refundMethod: status === "SUCCEEDED" ? "MANUAL" : null,
      });
      setRefund(updated);
    } catch (err) {
      setProcessError(
        err.response?.data?.message || "Failed to process refund. Please try again."
      );
    } finally {
      setProcessing(false);
      setProcessingStatus("");
    }
  };

  const handleCancel = async () => {
    setProcessing(true);
    setProcessingStatus("CANCELLED");
    setProcessError("");
    try {
      const updated = await billingService.cancelRefund(id, {
        cancelReason: "Cancelled by user",
      });
      setRefund(updated);
    } catch (err) {
      setProcessError(
        err.response?.data?.message || "Failed to cancel refund. Please try again."
      );
    } finally {
      setProcessing(false);
      setProcessingStatus("");
    }
  };

  const handleBack = () => {
    navigate(-1);
  };

  const handleRetry = () => fetchRefund();

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-gray-500">
        <Loader2 className="animate-spin mb-2" size={20} />
        <p>Loading refund details...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <Toast type="error" message={error} onClose={() => setError("")} duration={5000} />
        <button
          type="button"
          onClick={handleBack}
          className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
        >
          <ArrowLeft size={17} /> Back
        </button>
      </div>
    );
  }

  if (!refund) return null;

  const statusStyle =
    REFUND_STATUS_STYLES[refund.status] || REFUND_STATUS_STYLES.CANCELLED;
  const statusLabel = REFUND_STATUS_LABELS[refund.status] || refund.status;
  const typeLabel = REFUND_TYPE_LABELS[refund.refundType] || refund.refundType;
  const isPending = refund.status === "PENDING";

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Refund Details</h1>
          <p className="mt-1 text-sm text-gray-500">
            {refund.refundNumber}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleBack}
            disabled={processing}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
          >
            <ArrowLeft size={17} /> Back
          </button>
          <button
            type="button"
            onClick={handleRetry}
            disabled={processing}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw size={17} /> Refresh
          </button>
        </div>
      </div>

      {processError && (
        <Toast type="error" message={processError} onClose={() => setProcessError("")} duration={5000} />
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">Refund Information</h2>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="flex flex-col gap-0.5">
              <span className="text-xs text-gray-500">Refund Number</span>
              <span className="font-semibold text-gray-900">{refund.refundNumber}</span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-xs text-gray-500">Status</span>
              <span className={`inline-flex w-fit rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${statusStyle.classes}`}>
                {statusLabel}
              </span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-xs text-gray-500">Type</span>
              <span className="font-semibold text-gray-900">{typeLabel}</span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-xs text-gray-500">Amount</span>
              <span className="font-semibold text-gray-900">{formatInr(refund.amount)}</span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-xs text-gray-500">Currency</span>
              <span className="font-semibold text-gray-900">{refund.currency}</span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-xs text-gray-500">Created</span>
              <span className="font-semibold text-gray-900">{formatDateTime(refund.createdAt)}</span>
            </div>
            <div className="col-span-2 flex flex-col gap-0.5">
              <span className="text-xs text-gray-500">Reason</span>
              <span className="text-gray-900">{refund.reason}</span>
            </div>
            {refund.notes && (
              <div className="col-span-2 flex flex-col gap-0.5">
                <span className="text-xs text-gray-500">Notes</span>
                <span className="text-gray-900">{refund.notes}</span>
              </div>
            )}
            {refund.externalRefundReference && (
              <div className="col-span-2 flex flex-col gap-0.5">
                <span className="text-xs text-gray-500">External Reference</span>
                <span className="font-semibold text-gray-900">{refund.externalRefundReference}</span>
              </div>
            )}
            {refund.failureReason && (
              <div className="col-span-2 flex flex-col gap-0.5">
                <span className="text-xs text-gray-500">Failure Reason</span>
                <span className="text-rose-600">{refund.failureReason}</span>
              </div>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">Order & Payment</h2>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="flex flex-col gap-0.5">
              <span className="text-xs text-gray-500">Order Number</span>
              <span className="font-semibold text-gray-900">{refund.orderId?.orderNumber || "—"}</span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-xs text-gray-500">Order Total</span>
              <span className="font-semibold text-gray-900">{formatInr(refund.orderId?.totalAmount)}</span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-xs text-gray-500">Payment Method</span>
              <span className="font-semibold text-gray-900">{refund.paymentId?.method || "—"}</span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-xs text-gray-500">Payment Amount</span>
              <span className="font-semibold text-gray-900">{formatInr(refund.paymentId?.amount)}</span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-xs text-gray-500">Initiated By</span>
              <span className="font-semibold text-gray-900">{refund.initiatedBy?.name || "—"}</span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-xs text-gray-500">Processed By</span>
              <span className="font-semibold text-gray-900">{refund.processedBy?.name || "—"}</span>
            </div>
            {refund.processedAt && (
              <div className="col-span-2 flex flex-col gap-0.5">
                <span className="text-xs text-gray-500">Processed At</span>
                <span className="font-semibold text-gray-900">{formatDateTime(refund.processedAt)}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {canManage && isPending && (
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900 mb-3">Process Refund</h2>
          <p className="text-sm text-gray-500 mb-4">
            Confirm that the refund has been processed outside the system before marking it as succeeded.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleProcess("SUCCEEDED")}
              disabled={processing}
              className="inline-flex items-center gap-2 rounded-lg bg-teal-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-600 disabled:opacity-50"
            >
              {processing && processingStatus === "SUCCEEDED" ? (
                <Loader2 className="animate-spin" size={17} />
              ) : (
                <CheckCircle2 size={17} />
              )}
              Mark as Succeeded
            </button>
            <button
              type="button"
              onClick={() => handleProcess("FAILED")}
              disabled={processing}
              className="inline-flex items-center gap-2 rounded-lg bg-rose-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-600 disabled:opacity-50"
            >
              {processing && processingStatus === "FAILED" ? (
                <Loader2 className="animate-spin" size={17} />
              ) : (
                <XCircle size={17} />
              )}
              Mark as Failed
            </button>
            <button
              type="button"
              onClick={handleCancel}
              disabled={processing}
              className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
            >
              {processing && processingStatus === "CANCELLED" ? (
                <Loader2 className="animate-spin" size={17} />
              ) : (
                <Clock size={17} />
              )}
              Cancel Refund
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default RefundDetails;
