import { useCallback, useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Loader2,
  RefreshCw,
  Copy,
  CheckCircle2,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import Toast from "../../components/common/Toast";
import billingService from "../../services/billingService";
import { formatInr, formatDateTime } from "../../utils/orderFormat";

const CORRECTION_TYPES = [
  { value: "METHOD", label: "Payment Method", field: "method" },
  { value: "TRANSACTION_REF", label: "Transaction Reference", field: "transactionRef" },
  { value: "NOTES", label: "Notes", field: "notes" },
];

const CORRECTION_TYPE_LABELS = {
  METHOD: "Method",
  TRANSACTION_REF: "Transaction Reference",
  NOTES: "Notes",
};

const PaymentCorrection = () => {
  const { paymentId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [payment, setPayment] = useState(null);
  const [corrections, setCorrections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [success, setSuccess] = useState(false);

  const [correctionType, setCorrectionType] = useState("");
  const [correctedValue, setCorrectedValue] = useState("");
  const [reason, setReason] = useState("");
  const [notes, setNotes] = useState("");

  const canCorrect = user?.role === "admin";

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [paymentData, correctionsData] = await Promise.all([
        billingService.getPayment(paymentId),
        billingService.listPaymentCorrections(paymentId),
      ]);
      setPayment(paymentData);
      setCorrections(correctionsData.corrections || []);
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

  const selectedType = CORRECTION_TYPES.find((t) => t.value === correctionType);
  const existingValue =
    payment && selectedType ? String(payment[selectedType.field] || "") : "";

  const handleTypeChange = (value) => {
    setCorrectionType(value);
    setCorrectedValue("");
    setSubmitError("");
  };

  const handleValueChange = (value) => {
    setCorrectedValue(value);
    setSubmitError("");
  };

  const handleReasonChange = (value) => {
    setReason(value);
    setSubmitError("");
  };

  const handleNotesChange = (value) => {
    setNotes(value);
    setSubmitError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError("");

    if (!correctionType || !correctedValue.trim() || !reason.trim()) {
      setSubmitError("Correction type, new value, and reason are required.");
      return;
    }

    if (correctedValue.trim() === existingValue) {
      setSubmitError("New value must differ from the existing value.");
      return;
    }

    if (selectedType.field === "amount") {
      setSubmitError("Payment amount cannot be corrected.");
      return;
    }

    setSubmitting(true);

    try {
      await billingService.createPaymentCorrection({
        paymentId,
        orderId: payment.orderId,
        correctionType,
        fieldName: selectedType.field,
        previousValue: existingValue,
        correctedValue: correctedValue.trim(),
        reason: reason.trim(),
        notes: notes.trim() || null,
      });

      setSuccess(true);
    } catch (err) {
      setSubmitError(
        err.response?.data?.message ||
          "Failed to create correction. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRefresh = async () => {
    await fetchData();
  };

  const handleBack = () => {
    navigate(-1);
  };

  const copyValue = (text) => {
    navigator.clipboard.writeText(text || "");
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

  if (!payment) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Payment Correction</h1>
          <p className="mt-1 text-sm text-gray-500">
            Correct payment method, transaction reference, or notes. Amount cannot be modified.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw size={17} /> Refresh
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

      {submitError && (
        <Toast type="error" message={submitError} onClose={() => setSubmitError("")} duration={5000} />
      )}

      {success && (
        <Toast type="success" message="Payment correction recorded successfully." onClose={() => setSuccess(false)} duration={5000} />
      )}

      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm space-y-4">
        <h2 className="text-lg font-semibold text-gray-900">Payment Information</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="flex flex-col gap-0.5">
            <span className="text-xs text-gray-500">Payment Amount</span>
            <span className="font-semibold text-gray-900">{formatInr(payment.amount)}</span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-xs text-gray-500">Method</span>
            <span className="font-semibold text-gray-900">{payment.method}</span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-xs text-gray-500">Status</span>
            <span className="font-semibold text-gray-900">{payment.status}</span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-xs text-gray-500">Transaction Reference</span>
            <span className="font-semibold text-gray-900">{payment.transactionRef || "—"}</span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-xs text-gray-500">Total Refunded</span>
            <span className="font-semibold text-gray-900">{formatInr(payment.totalRefunded || 0)}</span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-xs text-gray-500">Recorded By</span>
            <span className="font-semibold text-gray-900">{payment.recordedBy?.name || "—"}</span>
          </div>
          <div className="col-span-2 flex flex-col gap-0.5">
            <span className="text-xs text-gray-500">Notes</span>
            <span className="text-gray-900">{payment.notes || "—"}</span>
          </div>
          <div className="col-span-2 flex flex-col gap-0.5">
            <span className="text-xs text-gray-500">Order</span>
            <span className="font-semibold text-gray-900">{payment.orderId?.orderNumber || "—"}</span>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">Create Correction</h2>
          {canCorrect ? (
            <span className="text-xs text-gray-500">Admin-only action</span>
          ) : null}
        </div>

        {!canCorrect && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
            <p className="text-sm text-amber-800">
              Payment correction requires administrator privileges. Your role ({user?.role}) is not authorized.
            </p>
          </div>
        )}

        {canCorrect && (
          <form onSubmit={handleSubmit} className="space-y-4 pt-4 border-t border-gray-100">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Correction Type <span className="text-rose-500">*</span>
              </label>
              <select
                value={correctionType}
                onChange={(e) => handleTypeChange(e.target.value)}
                disabled={submitting}
                className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100 disabled:opacity-50"
              >
                <option value="">Select correction type</option>
                {CORRECTION_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            {selectedType && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Existing Value
                </label>
                <div className="mt-1 flex gap-2">
                  <input
                    type="text"
                    value={existingValue}
                    readOnly
                    className="flex-1 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm text-gray-500 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => copyValue(existingValue)}
                    title="Copy to clipboard"
                    className="rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-600 transition hover:bg-gray-50"
                  >
                    <Copy size={16} />
                  </button>
                </div>
                <p className="mt-1 text-xs text-gray-500">
                  Field: {selectedType.field}
                </p>
              </div>
            )}

            {selectedType && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  New Value <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={correctedValue}
                  onChange={(e) => handleValueChange(e.target.value)}
                  placeholder={`Enter new ${selectedType.label.toLowerCase()}...`}
                  disabled={submitting}
                  className={`w-full rounded-lg border px-3 py-2.5 text-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100 disabled:opacity-50 ${submitError && "border-red-500 focus:border-red-500"}`}
                />
                {correctedValue.trim() === existingValue && correctedValue.trim() !== "" && (
                  <p className="mt-1 text-xs text-rose-500">
                    New value must differ from existing value.
                  </p>
                )}
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Correction Reason <span className="text-rose-500">*</span>
              </label>
              <textarea
                value={reason}
                onChange={(e) => handleReasonChange(e.target.value)}
                placeholder="Reason for correction..."
                rows={3}
                disabled={submitting}
                className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100 disabled:opacity-50"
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
                disabled={submitting}
                className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100 disabled:opacity-50"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                disabled={
                  submitting ||
                  !correctionType ||
                  !correctedValue.trim() ||
                  !reason.trim() ||
                  correctedValue.trim() === existingValue
                }
                className="inline-flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:opacity-50"
              >
                {submitting ? (
                  <Loader2 className="animate-spin" size={17} />
                ) : (
                  <CheckCircle2 size={17} />
                )}
                {submitting ? "Submitting..." : "Record Correction"}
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
        )}
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Correction History</h2>
          <p className="text-xs text-gray-500">
            {corrections.length} correction(s)
          </p>
        </div>

        {corrections.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-14 text-center">
            <p className="text-sm text-gray-500">
              No corrections recorded yet.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-5 py-3 text-xs uppercase tracking-wide text-gray-500">
                    Correction Number
                  </th>
                  <th className="px-5 py-3 text-xs uppercase tracking-wide text-gray-500">
                    Type
                  </th>
                  <th className="px-5 py-3 text-xs uppercase tracking-wide text-gray-500">
                    Field
                  </th>
                  <th className="px-5 py-3 text-xs uppercase tracking-wide text-gray-500">
                    Previous Value
                  </th>
                  <th className="px-5 py-3 text-xs uppercase tracking-wide text-gray-500">
                    Corrected Value
                  </th>
                  <th className="px-5 py-3 text-xs uppercase tracking-wide text-gray-500">
                    Corrected By
                  </th>
                  <th className="px-5 py-3 text-xs uppercase tracking-wide text-gray-500">
                    Date
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {corrections.map((correction) => (
                  <tr key={correction._id} className="transition hover:bg-gray-50">
                    <td className="px-5 py-3">
                      <p className="font-medium text-gray-900 text-sm">
                        {correction.correctionNumber}
                      </p>
                    </td>
                    <td className="px-5 py-3">
                      <p className="text-sm text-gray-900">
                        {CORRECTION_TYPE_LABELS[correction.correctionType] || correction.correctionType}
                      </p>
                    </td>
                    <td className="px-5 py-3">
                      <p className="text-sm text-gray-900">{correction.fieldName}</p>
                    </td>
                    <td className="px-5 py-3">
                      <p className="text-sm text-gray-500 truncate max-w-xs">
                        {correction.previousValue || "—"}
                      </p>
                    </td>
                    <td className="px-5 py-3">
                      <p className="text-sm font-semibold text-gray-900 truncate max-w-xs">
                        {correction.correctedValue}
                      </p>
                    </td>
                    <td className="px-5 py-3">
                      <p className="text-sm text-gray-900">
                        {correction.correctedBy?.name || "—"}
                      </p>
                    </td>
                    <td className="px-5 py-3">
                      <p className="text-sm text-gray-500">
                        {formatDateTime(correction.correctedAt)}
                      </p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default PaymentCorrection;
