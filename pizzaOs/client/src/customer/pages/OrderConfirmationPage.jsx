import { useLocation, useParams, Link } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";

const formatMoney = (paise) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
  }).format((Number(paise) || 0) / 100);

const OrderConfirmationPage = () => {
  const { state } = useLocation();
  const { orderNumber: routeNumber } = useParams();
  const order = state?.order;

  if (!order) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="text-2xl font-extrabold tracking-tight text-[#1F1B16]">
          Order confirmation unavailable
        </h1>
        <p className="mt-2 text-sm leading-6 text-[#6B5B4E]">
          We could not load your order details. If you completed checkout, your order
          number is {routeNumber ? `#${routeNumber}` : "shown on your receipt"}. Please
          keep it for reference.
        </p>
        <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
          <Link
            to="/order/menu"
            className="inline-flex items-center gap-2 rounded-xl bg-[#B91C1C] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#991B1B]"
          >
            Continue browsing
          </Link>
          <Link
            to="/order"
            className="inline-flex items-center gap-2 rounded-xl border border-[#E7D8C8] bg-white px-5 py-3 text-sm font-semibold text-[#1F1B16] transition hover:border-[#B91C1C]"
          >
            Back to home
          </Link>
        </div>
      </div>
    );
  }

  const items = Array.isArray(order.orderItems) ? order.orderItems : [];
  const fulfillment = order.orderType || "—";
  const status = order.orderStatus || "PENDING";

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:py-12">
      <div className="text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#E7F6EC] text-[#15803D]">
          <CheckCircle2 size={32} />
        </div>
        <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-[#1F1B16] sm:text-3xl">
          Your order has been placed!
        </h1>
        <p className="mt-2 text-sm leading-6 text-[#6B5B4E]">
          Thank you. Your order number is{" "}
          <span className="font-bold text-[#1F1B16]">{order.orderNumber}</span>.
        </p>
      </div>

      <div className="mt-8 space-y-6">
        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-[#F2E4D8]">
          <h2 className="text-lg font-bold text-[#1F1B16]">Order summary</h2>
          <ul className="mt-4 divide-y divide-[#F2E4D8]">
            {items.map((item, index) => (
              <li key={item._id || index} className="py-3 text-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-[#1F1B16]">
                      {item.quantity}× {item.itemName}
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
                    {item.specialInstructions && (
                      <p className="mt-0.5 text-xs italic text-[#6B5B4E]">
                        {item.specialInstructions}
                      </p>
                    )}
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-semibold text-[#1F1B16]">
                      {formatMoney(item.itemTotal)}
                    </p>
                    <p className="text-xs text-[#6B5B4E]">
                      {formatMoney(item.unitPrice)} each
                    </p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-4 space-y-1 border-t border-[#F2E4D8] pt-3 text-sm">
            <div className="flex justify-between text-[#6B5B4E]">
              <span>Subtotal</span>
              <span>{formatMoney(order.subtotal)}</span>
            </div>
            <div className="flex justify-between text-[#6B5B4E]">
              <span>Tax</span>
              <span>{formatMoney(order.taxAmount)}</span>
            </div>
            {order.deliveryCharge ? (
              <div className="flex justify-between text-[#6B5B4E]">
                <span>Delivery</span>
                <span>{formatMoney(order.deliveryCharge)}</span>
              </div>
            ) : null}
            {order.discountAmount ? (
              <div className="flex justify-between text-[#6B5B4E]">
                <span>Discount</span>
                <span>-{formatMoney(order.discountAmount)}</span>
              </div>
            ) : null}
            <div className="flex justify-between border-t border-[#F2E4D8] pt-2 text-base font-extrabold text-[#1F1B16]">
              <span>Total</span>
              <span>{formatMoney(order.totalAmount)}</span>
            </div>
          </div>
        </section>

        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-[#F2E4D8]">
          <h2 className="text-lg font-bold text-[#1F1B16]">Fulfillment details</h2>
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-[#6B5B4E]">Type</dt>
              <dd className="font-semibold text-[#1F1B16]">{fulfillment}</dd>
            </div>
            <div>
              <dt className="text-[#6B5B4E]">Status</dt>
              <dd className="font-semibold text-[#1F1B16]">{status}</dd>
            </div>
            {order.customerName && (
              <div>
                <dt className="text-[#6B5B4E]">Name</dt>
                <dd className="font-semibold text-[#1F1B16]">{order.customerName}</dd>
              </div>
            )}
            {order.customerPhone && (
              <div>
                <dt className="text-[#6B5B4E]">Phone</dt>
                <dd className="font-semibold text-[#1F1B16]">{order.customerPhone}</dd>
              </div>
            )}
            {order.customerEmail && (
              <div>
                <dt className="text-[#6B5B4E]">Email</dt>
                <dd className="font-semibold text-[#1F1B16]">{order.customerEmail}</dd>
              </div>
            )}
            {order.deliveryAddress && (
              <div className="sm:col-span-2">
                <dt className="text-[#6B5B4E]">Delivery address</dt>
                <dd className="font-semibold text-[#1F1B16]">{order.deliveryAddress}</dd>
              </div>
            )}
            {order.specialInstructions && (
              <div className="sm:col-span-2">
                <dt className="text-[#6B5B4E]">Special instructions</dt>
                <dd className="font-semibold text-[#1F1B16]">{order.specialInstructions}</dd>
              </div>
            )}
          </dl>
        </section>

        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-[#F2E4D8]">
          <h2 className="text-lg font-bold text-[#1F1B16]">Payment</h2>
          <p className="mt-2 text-sm text-[#6B5B4E]">
            Payment status: <span className="font-semibold text-[#1F1B16]">Pending</span>{" "}
            (no payment has been collected).
          </p>
        </section>

        <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link
            to={`/order/track/${order.orderNumber}`}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#B91C1C] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#991B1B]"
          >
            Track Order
          </Link>
          <Link
            to="/order/menu"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#EAD9C6] bg-white px-5 py-3 text-sm font-semibold text-[#1F1B16] transition hover:border-[#B91C1C]"
          >
            Continue browsing menu
          </Link>
          <Link
            to="/order"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#EAD9C6] bg-white px-5 py-3 text-sm font-semibold text-[#1F1B16] transition hover:border-[#B91C1C]"
          >
            Back to home
          </Link>
        </div>
      </div>
    </div>
  );
};

export default OrderConfirmationPage;
