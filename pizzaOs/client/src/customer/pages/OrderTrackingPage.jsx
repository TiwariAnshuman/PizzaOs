import { useState, useEffect } from "react";
import { useParams, useLocation, Link } from "react-router-dom";
import { Clock, RefreshCw, AlertCircle, CheckCircle2, Phone } from "lucide-react";

import { useOrderTracking } from "../hooks/useOrderTracking";
import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_STYLES,
  ORDER_TYPE_LABELS,
  formatInr,
  formatDateTime,
  maskPhone,
} from "../../utils/orderFormat";

const TRACKING_TOKEN_KEY = (orderNumber) => `trackingToken_${orderNumber}`;

const ORDER_FLOW = ["PENDING", "CONFIRMED", "PREPARING", "READY", "COMPLETED"];

const OrderTrackingPage = () => {
  const { orderNumber: routeOrderNumber } = useParams();
  const { state } = useLocation();

  const [orderNumber, setOrderNumber] = useState(routeOrderNumber || "");
  const [token, setToken] = useState(
    state?.trackingToken ||
      sessionStorage.getItem(TRACKING_TOKEN_KEY(routeOrderNumber || "")) ||
      ""
  );
  const [orderFromState, setOrderFromState] = useState(state?.order || null);
  const [verifyError, setVerifyError] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [phone, setPhone] = useState("");

  const {
    status,
    order,
    connected,
    connecting,
    reconnecting,
    error: socketError,
  } = useOrderTracking(orderNumber, token);

  useEffect(() => {
    if (routeOrderNumber && routeOrderNumber !== orderNumber) {
      setOrderNumber(routeOrderNumber);
      setToken(
        state?.trackingToken ||
          sessionStorage.getItem(TRACKING_TOKEN_KEY(routeOrderNumber)) ||
          ""
      );
      setOrderFromState(state?.order || null);
    }
  }, [routeOrderNumber, state, orderNumber]);

  const handleVerify = async (e) => {
    e.preventDefault();
    setVerifyError("");
    setVerifying(true);
    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL || "http://localhost:5000/api"}/public/orders/${encodeURIComponent(
          orderNumber
        )}/tracking-token?phone=${encodeURIComponent(phone.trim())}`
      );
      const data = await response.json();
      if (!response.ok || !data.success) {
        setVerifyError(
          (data && data.message) || "Unable to verify this order."
        );
        setVerifying(false);
        return;
      }
      setToken(data.trackingToken);
      sessionStorage.setItem(
        TRACKING_TOKEN_KEY(orderNumber),
        data.trackingToken
      );
      if (data.orderNumber) {
        sessionStorage.setItem(
          `trackingOrder_${orderNumber}`,
          JSON.stringify({ orderNumber: data.orderNumber })
        );
      }
      setVerifying(false);
    } catch (err) {
      setVerifyError("Network error. Please try again.");
      setVerifying(false);
    }
  };

  const hasToken = Boolean(token);
  const showVerify = !hasToken && Boolean(orderNumber);
  const displayOrder = orderFromState || order;
  const currentStatus = status || (displayOrder ? displayOrder.orderStatus : null);

  if (!orderNumber) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <AlertCircle size={34} className="mx-auto text-[#B91C1C]" />
        <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-[#1F1B16]">
          Order tracking unavailable
        </h1>
        <p className="mt-2 text-sm leading-6 text-[#6B5B4E]">
          Please open your order from the confirmation page or use the order
          lookup below.
        </p>
        <Link
          to="/order/menu"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#B91C1C] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#991B1B]"
        >
          Browse menu
        </Link>
      </div>
    );
  }

  if (showVerify) {
    return (
      <div className="mx-auto max-w-md px-4 py-20">
        <div className="rounded-2xl border border-[#EAD9C6] bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-[#1F1B16] mb-4">Verify order</h2>
          <p className="text-sm text-[#6B5B4E] mb-6">
            Enter the phone number used when placing order{" "}
            <span className="font-semibold">#{orderNumber}</span>.
          </p>
          {verifyError && (
            <p className="mb-4 text-sm font-medium text-red-600">
              {verifyError}
            </p>
          )}
          <form onSubmit={handleVerify}>
            <label className="block">
              <span className="text-sm font-medium text-[#1F1B16]">
                Phone number
              </span>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E7D8C8] bg-[#FFF9F3] px-3 py-2 text-sm text-[#1F1B16] focus:border-[#B91C1C] focus:outline-none"
                placeholder="+91 98765 43210"
              />
            </label>
            <button
              type="submit"
              disabled={verifying}
              className="mt-5 w-full rounded-xl bg-[#B91C1C] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#991B1B] disabled:opacity-50"
            >
              {verifying ? "Verifying..." : "Verify and track"}
            </button>
          </form>
          <p className="mt-5 text-xs text-[#6B5B4E]">
            Tracking is live once verified. Refreshing this page retains your
            verified session.
          </p>
        </div>
        <div className="mt-6 flex justify-center">
          <Link
            to="/order/menu"
            className="inline-flex items-center gap-2 rounded-xl border border-[#EAD9C6] bg-white px-5 py-3 text-sm font-semibold text-[#1F1B16] transition hover:border-[#B91C1C]"
          >
            Browse menu
          </Link>
        </div>
      </div>
    );
  }

  const statusStyle =
    ORDER_STATUS_STYLES[currentStatus] || ORDER_STATUS_STYLES.UNKNOWN;
  const statusLabel =
    ORDER_STATUS_LABELS[currentStatus] || currentStatus;
  const typeLabel = ORDER_TYPE_LABELS[displayOrder?.orderType] || "-";
  const isTerminal =
    currentStatus === "COMPLETED" || currentStatus === "CANCELLED";
  const currentIndex = ORDER_FLOW.indexOf(currentStatus || "");

  let connectionLabel = "Connecting...";
  let connectionState = "connecting";
  if (connected) {
    connectionLabel = "Live";
    connectionState = "live";
  } else if (reconnecting) {
    connectionLabel = "Reconnecting...";
    connectionState = "reconnecting";
  } else if (connecting) {
    connectionLabel = "Connecting...";
    connectionState = "connecting";
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:py-12">
      <div className="flex items-center gap-3 mb-1">
        <Link
          to="/order/menu"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#6B5B4E] hover:text-[#1F1B16]"
        >
          Browse menu
        </Link>
      </div>
      <h1 className="text-2xl font-extrabold tracking-tight text-[#1F1B16] sm:text-3xl">
        Order tracking
      </h1>
      <p className="mt-1 text-sm text-[#6B5B4E]">
        Order <span className="font-semibold">#{orderNumber}</span>
      </p>

      <div className="mt-8 space-y-6">
        <section className="rounded-2xl border border-[#EAD9C6] bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold text-[#1F1B16] mb-3">
            Order status
          </h2>
          <div className="flex items-center gap-3">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${statusStyle}`}
            >
              {statusLabel}
            </span>
            {isTerminal && currentStatus === "CANCELLED" && (
              <span className="text-xs text-[#B91C1C] font-medium">
                Cancelled
              </span>
            )}
          </div>
          <div className="mt-4 flex items-center gap-2 text-sm">
            <span
              className={`w-2 h-2 rounded-full ${
                connectionState === "live"
                  ? "bg-[#15803D]"
                  : connectionState === "reconnecting"
                    ? "bg-[#B91C1C]"
                    : "bg-[#EAD9C6]"
              }`}
            />
            <span className={`text-[#6B5B4E] ${connected ? "font-medium" : ""}`}>
              {connectionLabel}
            </span>
            {connectionState === "reconnecting" && (
              <RefreshCw size={14} className="text-[#6B5B4E] animate-spin" />
            )}
          </div>
          {socketError && (
            <p className="mt-2 text-xs font-medium text-red-600">
              {socketError}
            </p>
          )}
        </section>

        <section className="rounded-2xl border border-[#EAD9C6] bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold text-[#1F1B16] mb-3">Order details</h2>
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
            <div className="sm:col-span-2">
              <dt className="text-[#6B5B4E]">Order number</dt>
              <dd className="font-semibold text-[#1F1B16]">
                #{orderNumber}
              </dd>
            </div>
            <div>
              <dt className="text-[#6B5B4E]">Type</dt>
              <dd className="font-semibold text-[#1F1B16]">{typeLabel}</dd>
            </div>
            <div>
              <dt className="text-[#6B5B4E]">Created</dt>
              <dd className="font-semibold text-[#1F1B16]">
                {formatDateTime(displayOrder?.createdAt)}
              </dd>
            </div>
            {displayOrder?.customerName && (
              <div>
                <dt className="text-[#6B5B4E]">Customer</dt>
                <dd className="font-semibold text-[#1F1B16]">
                  {displayOrder.customerName}
                </dd>
              </div>
            )}
            {displayOrder?.customerPhone && (
              <div>
                <dt className="text-[#6B5B4E]">Phone</dt>
                <dd className="font-semibold text-[#1F1B16]">
                  {maskPhone(displayOrder.customerPhone)}
                </dd>
              </div>
            )}
          </dl>
        </section>

        <section className="rounded-2xl border border-[#EAD9C6] bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold text-[#1F1B16] mb-3">
            Order items
          </h2>
          <ul className="space-y-3">
            {(displayOrder?.orderItems || []).map((item) => (
              <li key={item.itemName || item._id} className="flex items-start justify-between gap-3 text-sm border-b border-[#F2E4D8] pb-3 last:border-0">
                <div className="min-w-0">
                  <p className="font-semibold text-[#1F1B16]">
                    {item.quantity}\u00d7 {item.itemName}
                  </p>
                  {Array.isArray(item.selectedCustomizations) &&
                    item.selectedCustomizations.length > 0 && (
                      <p className="mt-0.5 text-xs text-[#6B5B4E]">
                        {item.selectedCustomizations
                          .map((c) => c.optionName)
                          .filter(Boolean)
                          .join(", ")}
                      </p>
                    )}
                </div>
                <span className="font-semibold text-[#1F1B16]">
                  {formatInr(item.itemTotal)}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-3 border-t border-[#F2E4D8] pt-3 flex justify-between text-sm font-semibold text-[#1F1B16]">
            <span>Total</span>
            <span>{formatInr(displayOrder?.totalAmount || 0)}</span>
          </div>
        </section>

        <section className="rounded-2xl border border-[#EAD9C6] bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold text-[#1F1B16] mb-3">
            Status history
          </h2>
          <div className="space-y-3">
            {ORDER_FLOW.map((step) => {
              const reached =
                currentIndex >= 0 && ORDER_FLOW.indexOf(step) <= currentIndex;
              return (
                <div
                  key={step}
                  className="flex items-center gap-3 px-3 py-2 rounded-xl border transition"
                >
                  <div className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${reached ? "bg-[#B91C1C] text-white border-[#B91C1C]" : "bg-[#FFF8EF] text-[#6B5B4E] border-[#EAD9C6]"}`}>
                    {ORDER_FLOW.indexOf(step) + 1}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className={`text-sm font-semibold ${reached ? "text-[#1F1B16]" : "text-[#6B5B4E]"}`}>
                      {ORDER_STATUS_LABELS[step] || step}
                    </p>
                    {step === currentStatus && (
                      <p className="text-[10px] text-[#B91C1C] font-medium mt-0.5">
                        Current
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
          <Link
            to="/order/menu"
            className="inline-flex items-center gap-2 rounded-xl border border-[#EAD9C6] bg-white px-5 py-3 text-sm font-semibold text-[#1F1B16] transition hover:border-[#B91C1C]"
          >
            Browse menu
          </Link>
        </div>
      </div>
    </div>
  );
};

export default OrderTrackingPage;
