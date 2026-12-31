import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Printer, ArrowLeft, RefreshCw } from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import Toast from "../../components/common/Toast";
import InvoicePrintLayout from "../../components/orders/InvoicePrintLayout";
import billingService from "../../services/billingService";

const InvoiceView = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [printing, setPrinting] = useState(false);
  const requestRef = useRef(0);
  const prevIdRef = useRef(id);
  const hasFetchedRef = useRef(false);

  const canManage = user
    ? ["admin", "manager", "cashier"].includes(user.role)
    : false;

  // Reset fetch guard when invoice ID changes (navigation to a different invoice)
  useEffect(() => {
    if (prevIdRef.current !== id) {
      prevIdRef.current = id;
      hasFetchedRef.current = false;
    }
  }, [id]);

  const fetchInvoice = useCallback(async () => {
    const requestId = ++requestRef.current;
    setLoading(true);
    setError("");
    try {
      const data = await billingService.getInvoiceForPrint(id);
      if (requestId !== requestRef.current) return;
      setInvoice(data);
    } catch (err) {
      if (requestId !== requestRef.current) return;
      setError(
        err.response?.data?.message || "Unable to load invoice. Please try again."
      );
    } finally {
      if (requestId === requestRef.current) {
        setLoading(false);
      }
    }
  }, [id]);

  useEffect(() => {
    if (hasFetchedRef.current) return;
    hasFetchedRef.current = true;
    fetchInvoice();
  }, [fetchInvoice]);

  const handlePrint = () => setPrinting(true);

  const handlePrintComplete = useCallback(() => setPrinting(false), []);

  const handleRetry = () => fetchInvoice();

  const handleBack = () => {
    navigate(-1);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Invoice</h1>
          <p className="mt-1 text-sm text-gray-500">
            View, print, or void invoice {id ? `#${id.slice(-6)}` : ""}.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleBack}
            disabled={loading || printing}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
          >
            <ArrowLeft size={17} /> Back
          </button>
          {canManage && (
            <button
              type="button"
              onClick={handlePrint}
              disabled={loading || printing || !invoice}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:opacity-50"
            >
              <Printer size={17} />
              {printing ? "Printing..." : "Print Invoice"}
            </button>
          )}
          <button
            type="button"
            onClick={handleRetry}
            disabled={loading || printing}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw size={17} /> Refresh
          </button>
        </div>
      </div>

      {error && (
        <Toast type="error" message={error} onClose={() => setError("")} duration={5000} />
      )}

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-gray-500">
          <RefreshCw className="animate-spin mb-2" size={20} />
          <p>Loading invoice...</p>
        </div>
      ) : invoice ? (
        <InvoicePrintLayout
          invoice={invoice}
          format="a4"
          onPrintComplete={handlePrintComplete}
        />
      ) : null}
    </div>
  );
};

export default InvoiceView;
