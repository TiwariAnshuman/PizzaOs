import { useEffect } from "react";
import { Mail, Phone } from "lucide-react";
import { formatInr, formatDateTime, maskPhone } from "../../utils/orderFormat";

const INVOICE_STATUSES_LABELS = {
  ISSUED: "Issued",
  VOIDED: "Voided",
};

const PAYMENT_STATUS_LABELS = {
  UNPAID: "Unpaid",
  PARTIALLY_PAID: "Partially Paid",
  PAID: "Paid",
  REFUND_PENDING: "Refund Pending",
  PARTIALLY_REFUNDED: "Partially Refunded",
  REFUNDED: "Refunded",
};

const ORDER_TYPE_LABELS = {
  DINE_IN: "Dine In",
  TAKEAWAY: "Takeaway",
  DELIVERY: "Delivery",
};

const InvoicePrintLayout = ({
  invoice,
  format = "a4",
  onPrintComplete,
}) => {
  useEffect(() => {
    if (!invoice) return;

    const handleAfterPrint = () => {
      if (onPrintComplete) onPrintComplete();
    };

    if (typeof window !== "undefined" && typeof window.print === "function") {
      const originalAfterPrint = window.onafterprint;
      window.onafterprint = (...args) => {
        handleAfterPrint();
        if (originalAfterPrint) originalAfterPrint(...args);
      };

      window.print();
    } else if (onPrintComplete) {
      onPrintComplete();
    }

    return () => {
      window.onafterprint = null;
    };
  }, [invoice, format, onPrintComplete]);

  if (!invoice) return null;

  const orderItems = Array.isArray(invoice.orderItems) ? invoice.orderItems : [];
  const issuedByName = invoice.issuedBy?.name || "Staff";
  const orderTypeLabel =
    ORDER_TYPE_LABELS[invoice.orderType] || invoice.orderType || "—";
  const paymentStatusLabel =
    PAYMENT_STATUS_LABELS[invoice.paymentStatusSnapshot] ||
    invoice.paymentStatusSnapshot ||
    "—";
  const invoiceStatusLabel =
    INVOICE_STATUSES_LABELS[invoice.status] || invoice.status || "—";
  const isVoided = invoice.status === "VOIDED";

  const customerPhoneMasked = maskPhone(invoice.customerPhone);
  const totalAmount = Number(invoice.totalAmount || 0);
  const subtotal = Number(invoice.subtotal || 0);
  const discountAmount = Number(invoice.discountAmount || 0);
  const taxAmount = Number(invoice.taxAmount || 0);
  const deliveryCharge = Number(invoice.deliveryCharge || 0);
  const totalPaidSnapshot = Number(invoice.totalPaidSnapshot || 0);
  const remaining = Math.max(0, totalAmount - totalPaidSnapshot);

  const isThermal = format === "thermal";
  const containerStyle = {
    width: isThermal ? "80mm" : "210mm",
    minHeight: isThermal ? "auto" : "297mm",
    margin: "0 auto",
    background: "#ffffff",
  };

  return (
    <div
      className="print-layout"
      data-format={format}
      style={containerStyle}
    >
      <div className="mb-4 border-b border-gray-200 pb-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="h-6 w-6 rounded-full bg-orange-500 flex items-center justify-center text-white text-xs font-bold">
            P
          </div>
          <div>
            <div className="text-sm font-bold text-gray-900">PizzaOS</div>
            <div className="text-xs text-gray-500">PizzaOS Restaurant</div>
          </div>
        </div>
        <div className="text-right">
          <div className="text-xs font-bold text-gray-900 uppercase tracking-wider">
            {isThermal ? "RECEIPT" : "TAX INVOICE"}
          </div>
          {isVoided && (
            <div className="text-[10px] font-bold text-rose-500 uppercase tracking-wider mt-0.5">
              VOIDED
            </div>
          )}
        </div>
      </div>

      <div className="print-body space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
          <div className="flex flex-col gap-0.5">
            <span className="text-gray-500">Invoice #</span>
            <span className="font-semibold text-gray-900">{invoice.invoiceNumber}</span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-gray-500">Order</span>
            <span className="font-semibold text-gray-900">
              {invoice.orderNumber || "—"}
            </span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-gray-500">Date</span>
            <span className="font-semibold text-gray-900">
              {formatDateTime(invoice.issuedAt || invoice.createdAt)}
            </span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-gray-500">Type</span>
            <span className="font-semibold text-gray-900">{orderTypeLabel}</span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-gray-500">Status</span>
            <span className="font-semibold text-gray-900">{invoiceStatusLabel}</span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-gray-500">Served By</span>
            <span className="font-semibold text-gray-900">{issuedByName}</span>
          </div>
        </div>

        {(invoice.customerName || invoice.customerPhone || invoice.customerEmail) && (
          <div className="border border-gray-100 rounded p-2">
            <div className="text-[10px] font-bold text-gray-500 uppercase mb-1">Customer</div>
            {invoice.customerName && (
              <div className="flex items-center gap-1.5 text-xs text-gray-700">
                <Phone size={13} className="text-gray-400" />
                <span>{invoice.customerName}</span>
              </div>
            )}
            {invoice.customerPhone && (
              <div className="flex items-center gap-1.5 text-xs text-gray-700">
                <Phone size={13} className="text-gray-400" />
                <span>{customerPhoneMasked}</span>
              </div>
            )}
            {invoice.customerEmail && (
              <div className="flex items-center gap-1.5 text-xs text-gray-700">
                <Mail size={13} className="text-gray-400" />
                <span>{invoice.customerEmail}</span>
              </div>
            )}
          </div>
        )}

        <div className="border border-gray-200 rounded">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="px-2 py-1.5 text-left text-gray-500 font-semibold">Item</th>
                <th className="px-2 py-1.5 text-right text-gray-500 font-semibold">Qty</th>
                <th className="px-2 py-1.5 text-right text-gray-500 font-semibold">Unit Price</th>
                <th className="px-2 py-1.5 text-right text-gray-500 font-semibold">Total</th>
              </tr>
            </thead>
            <tbody>
              {orderItems.length > 0 ? (
                orderItems.map((item, index) => (
                  <tr key={item._id || index} className="border-b border-gray-100 last:border-0">
                    <td className="px-2 py-2 text-gray-800">
                      <div className="font-medium">{item.itemName}</div>
                      {item.selectedCustomizations &&
                        item.selectedCustomizations.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-0.5">
                            {item.selectedCustomizations.map((c, ci) => (
                              <span
                                key={ci}
                                className="px-1 py-0.5 rounded text-[10px] bg-orange-50 text-orange-700 border border-orange-100 font-semibold"
                              >
                                +{c.optionName}
                              </span>
                            ))}
                          </div>
                      )}
                      {item.specialInstructions && (
                        <div className="mt-0.5 text-[10px] text-gray-500 italic">
                          {item.specialInstructions}
                        </div>
                      )}
                    </td>
                    <td className="px-2 py-2 text-right text-gray-800">{item.quantity}</td>
                    <td className="px-2 py-2 text-right text-gray-800">{formatInr(item.unitPrice)}</td>
                    <td className="px-2 py-2 text-right text-gray-800 font-medium">{formatInr(item.itemTotal)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="px-2 py-4 text-center text-gray-500 text-xs">
                    No items
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="space-y-1">
          <div className="flex justify-between text-xs text-gray-700">
            <span>Subtotal</span>
            <span className="text-right">{formatInr(subtotal)}</span>
          </div>
          {discountAmount > 0 && (
            <div className="flex justify-between text-xs text-gray-700">
              <span>Discount</span>
              <span className="text-right">- {formatInr(discountAmount)}</span>
            </div>
          )}
          {taxAmount > 0 && (
            <div className="flex justify-between text-xs text-gray-700">
              <span>Tax ({invoice.taxRate ? `${invoice.taxRate}%` : ""})</span>
              <span className="text-right">{formatInr(taxAmount)}</span>
            </div>
          )}
          {deliveryCharge > 0 && (
            <div className="flex justify-between text-xs text-gray-700">
              <span>Delivery Charge</span>
              <span className="text-right">{formatInr(deliveryCharge)}</span>
            </div>
          )}
          <div className="flex justify-between text-sm font-bold text-gray-900 border-t border-gray-200 pt-2">
            <span>Total</span>
            <span className="text-right">{formatInr(totalAmount)}</span>
          </div>
          <div className="flex justify-between text-xs text-gray-600">
            <span>Payment Status</span>
            <span className="text-right">{paymentStatusLabel}</span>
          </div>
          {totalPaidSnapshot > 0 && (
            <div className="flex justify-between text-xs text-gray-600">
              <span>Amount Paid</span>
              <span className="text-right">{formatInr(totalPaidSnapshot)}</span>
            </div>
          )}
          {remaining > 0 && (
            <div className="flex justify-between text-xs text-gray-600">
              <span>Balance Due</span>
              <span className="text-right text-orange-600 font-medium">{formatInr(remaining)}</span>
            </div>
          )}
        </div>

        {invoice.voidReason && (
          <div className="border border-rose-100 bg-rose-50 rounded p-2">
            <div className="flex items-center gap-1 text-[10px] text-rose-700 font-bold">
              Void Reason: {invoice.voidReason}
            </div>
          </div>
        )}

        <div className="mt-4 pt-3 border-t border-gray-200 text-center text-[10px] text-gray-400 space-y-1">
          <div>Thank you for your business!</div>
          <div>Generated on {formatDateTime(new Date().toISOString())}</div>
        </div>
      </div>
    </div>
  );
};

export default InvoicePrintLayout;
