import { useCallback, useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  RefreshCw,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import Toast from "../../components/common/Toast";
import billingService from "../../services/billingService";
import {
  formatInr,
  canUpdateStatusRole,
} from "../../utils/orderFormat";

const CreateRefund = () => {
  const { paymentId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [payment, setPayment] = useState(null);
  const [refundable, setRefundable] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [successRefund, setSuccessRefund] = useState(null);

  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [notes, setNotes] = useState("");
  const [submitError, setSubmitError] = useState("");

  const canManage = canUpdateStatusRole(user?.role);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [paymentData, refundableData] = await Promise.all([
        billingService.getRefundableAmount(paymentId),
      ]);
      setRefundable(refundableData);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load payment details. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, [paymentId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleAmountChange = (value) => {
    setAmount(value);
    setSubmitError("");
  };

  const handleReasonChange = (value) => {
    setReason(value);
    setSubmitError("");
  };

  const handleNotesChange = (value) => {
    setNotes(value);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError("");

    if (!amount || !reason.trim()) {
      setSubmitError("Amount and reason are required.");
      return;
    }

    const amountPaise = Number(amount);
    if (!Number.isInteger(amountPaise) || amountPaise <= 0) {
      setSubmitError("Amount must be a positive integer in paise.");
      return;
    }

    if (refundable && amountPaise > refundable.refundableAmount) {
      setSubmitError(
        `Amount exceeds refundable balance of ${formatInr(refundable.refundableAmount)}.`
      );
      return;
    }

    setSubmitting(true);

    try {
      const refund = await billingService.createRefund({
        paymentId: refundable?.payment?._id || paymentId,
        orderId: refundable?.payment?.orderId,
        amount: amountPaise,
        reason: reason.trim(),
        notes: notes.trim() || null,
      });

      setSuccessRefund(refund);
      setSuccess(true);
    } catch (err) {
      setSubmitError(
        err.response?.data?.message || "Failed to create refund. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleBack = () => {
    navigate(-1);
  };

  const handleViewRefund = () => {
    if (successRefund?._id) {
      navigate(`/refunds/${successRefund._id}`);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-gray-500">
        <Loader2 className="animate-spin mb-2" size={20} />
        <p>Loading payment details...</p>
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

  if (success && successRefund) {
    return (
      <div className="space-y-6">
        <div className="rounded-xl border border-teal-200 bg-teal-50 p-6 text-center">
          <CheckCircle2 className="mx-auto mb-3 text-teal-500" size={40} />
          <h2 className="text-lg font-bold text-teal-800">Refund Created</h2>
          <p className="mt-2 text-sm text-teal-700">
            Refund {successRefund.refundNumber} has been created successfully.
          </p>
          <p className="mt-1 text-xs text-teal-600">
            Status: {successRefund.status}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleViewRefund}
            className="inline-flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600"
          >
            View Refund Details
          </button>
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
          >
            <ArrowLeft size={17} /> Back
          </button>
        </div>
      </div>
    );
  }

  const refundableAmount = refundable?.refundableAmount ?? 0;
  const paymentAmount = refundable?.paymentAmount ?? 0;
  const totalRefunded = refundable?.totalRefunded ?? 0;

  const amountPaise = Number(amount) || 0;
  const refundType = amountPaise >= refundableAmount && refundableAmount > 0 ? "FULL" : "PARTIAL";

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Create Refund</h1>
          <p className="mt-1 text-sm text-gray-500">
            Initiate a refund for payment.
          </p>
        </div>
        <button
          type="button"
          onClick={handleBack}
          disabled={submitting}
          className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
        >
          <ArrowLeft size={17} /> Back
        </button>
      </div>

      {submitError && (
        <Toast type="error" message={submitError} onClose={() => setSubmitError("")} duration={5000} />
      )}

      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Payment Details</h2>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="flex flex-col gap-0.5">
              <span className="text-xs text-gray-500">Payment Amount</span>
              <span className="text-sm font-semibold text-gray-900">{formatInr(paymentAmount)}</span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-xs text-gray-500">Already Refunded</span>
              <span className="text-sm font-semibold text-gray-900">{formatInr(totalRefunded)}</span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-xs text-gray-500">Refundable Balance</span>
              <span className="text-sm font-semibold text-teal-600">{formatInr(refundableAmount)}</span>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 pt-4 border-t border-gray-100">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Refund Amount (in paise)
            </label>
            <input
              type="number"
              value={amount}
              onChange={(e) => handleAmountChange(e.target.value)}
              placeholder="Enter amount in paise"
              min={1}
              max={refundableAmount}
              className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
            />
            {amount && (
              <p className="mt-1 text-xs text-gray-500">
                ≈ {formatInr(amountPaise)} — Type: {refundType}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Refund Reason <span className="text-rose-500">*</span>
            </label>
            <textarea
              value={reason}
              onChange={(e) => handleReasonChange(e.target.value)}
              placeholder="Reason for refund..."
              rows={3}
              className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Notes (optional)
            </label>
            <textarea
              value={notes}
              onChange={(e) => handleNotesChange(e.target.value)}
              placeholder="Additional notes..."
              rows={2}
              className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
            />
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="submit"
              disabled={submitting || !amount || !reason.trim()}
              className="inline-flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:opacity-50"
            >
              {submitting ? (
                <Loader2 className="animate-spin" size={17} />
              ) : (
                <CheckCircle2 size={17} />
              )}
              {submitting ? "Creating..." : "Create Refund"}
            </button>
            <button
              type="button"
              onClick={handleBack}
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateRefund;
