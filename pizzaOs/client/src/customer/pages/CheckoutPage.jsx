import { useState, useEffect, useMemo, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import { ArrowLeft, ShoppingBag } from "lucide-react";

import { useCart } from "../hooks/useCart";
import CartSummary from "../components/CartSummary";
import customerOrderService from "../services/customerOrderService";

const ORDER_TYPES = [
  { value: "DINE_IN", label: "Dine in" },
  { value: "TAKEAWAY", label: "Takeaway" },
  { value: "DELIVERY", label: "Delivery" },
];

const MAX_SPECIAL = 500;

const validatePhone = (value) => {
  const cleaned = value.replace(/[\s\-()]/g, "");
  return /^(\+91|91|0)?[6-9]\d{9}$/.test(cleaned);
};

const validateEmail = (value) => {
  if (!value.trim()) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
};

const validatePincode = (value) => /^\d{6}$/.test(value.trim());

const CheckoutPage = () => {
  const navigate = useNavigate();
  const { items, hydrated, subtotalPaise, clearCart } = useCart();

  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    email: "",
    orderType: "TAKEAWAY",
    specialInstructions: "",
    deliveryAddress: "",
    pincode: "",
  });

  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const placedRef = useRef(false);

  const normalizePhone = (value) => {
    const digits = String(value || "").replace(/\D/g, "");
    if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
    if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
    return digits;
  };

  useEffect(() => {
    if (placedRef.current) return;
    if (hydrated && items.length === 0) {
      navigate("/order/cart", { replace: true });
    }
  }, [hydrated, items, navigate]);

  const errors = useMemo(() => {
    const e = {};
    const name = form.fullName.trim();
    if (!name) e.fullName = "Full name is required.";
    else if (name.length < 2) e.fullName = "Full name is too short.";

    if (!form.phone.trim()) e.phone = "Phone number is required.";
    else if (!validatePhone(form.phone)) e.phone = "Enter a valid Indian phone number.";

    if (form.email.trim() && !validateEmail(form.email)) {
      e.email = "Enter a valid email address.";
    }

    if (form.orderType === "DELIVERY") {
      if (!form.deliveryAddress.trim()) e.deliveryAddress = "Delivery address is required.";
      if (!form.pincode.trim()) e.pincode = "Pincode is required.";
      else if (!validatePincode(form.pincode)) e.pincode = "Enter a valid 6-digit pincode.";
    }

    if (form.specialInstructions.length > MAX_SPECIAL) {
      e.specialInstructions = `Special instructions must be at most ${MAX_SPECIAL} characters.`;
    }

    return e;
  }, [form]);

  const showError = (field) => (touched[field] || submitted) && errors[field];

  const updateField = (field, value) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const markTouched = (field) =>
    setTouched((prev) => ({ ...prev, [field]: true }));

  const needsAddress = form.orderType === "DELIVERY";

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
        <div className="h-8 w-40 animate-pulse rounded-lg bg-[#F6E4D3]" />
        <div className="mt-6 grid gap-6 lg:grid-cols-[2fr_1fr]">
          <div className="space-y-4">
            {Array.from({ length: 2 }).map((_, index) => (
              <div key={index} className="h-32 animate-pulse rounded-2xl bg-white" />
            ))}
          </div>
          <div className="h-48 animate-pulse rounded-2xl bg-white" />
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FDE8E4] text-[#B91C1C]">
          <ShoppingBag size={30} />
        </div>
        <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-[#1F1B16]">
          Your cart is empty
        </h1>
        <p className="mt-2 text-sm leading-6 text-[#6B5B4E]">
          Add items to your cart before checkout.
        </p>
        <Link
          to="/order/menu"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#B91C1C] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#991B1B]"
        >
          Browse the menu
        </Link>
      </div>
    );
  }

  const isValid = Object.keys(errors).length === 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitted(true);
    setSubmitError("");
    if (!isValid || submitting || items.length === 0) return;

    setSubmitting(true);
    try {
      const payload = {
        customer: {
          name: form.fullName.trim(),
          phone: normalizePhone(form.phone),
          email: form.email.trim() || undefined,
        },
        fulfillmentType: form.orderType,
        deliveryAddress:
          form.orderType === "DELIVERY"
            ? `${form.deliveryAddress.trim()}, ${form.pincode}`
            : undefined,
        specialInstructions: form.specialInstructions.trim() || undefined,
        items: items.map((item) => ({
          menuItemId: item.productId,
          quantity: item.quantity,
          selectedCustomizations: (item.selections || []).map((selection) => ({
            groupId: selection.groupId,
            optionIds: selection.optionIds,
          })),
          specialInstructions: item.specialInstructions || undefined,
        })),
      };

      const data = await customerOrderService.createOrder(payload);
      placedRef.current = true;
      const orderNumber = data.order?.orderNumber;
      if (orderNumber) {
        sessionStorage.setItem(
          `trackingToken_${orderNumber}`,
          data.trackingToken || ""
        );
        sessionStorage.setItem(
          `trackingOrder_${orderNumber}`,
          JSON.stringify(data.order)
        );
      }
      clearCart();
      navigate(`/order/confirmation/${orderNumber}`, {
        replace: true,
        state: { order: data.order },
      });
    } catch (err) {
      const message =
        err?.response?.data?.message ||
        (err?.code === "ERR_NETWORK"
          ? "Network error. Please check your connection and try again."
          : "Unable to place order. Please try again.");
      setSubmitError(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
      <div className="flex items-center gap-3">
        <Link
          to="/order/cart"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#6B5B4E] hover:text-[#1F1B16]"
        >
          <ArrowLeft size={16} />
          Back to cart
        </Link>
      </div>
      <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[#1F1B16] sm:text-4xl">
        Checkout
      </h1>
      <p className="mt-1 text-sm text-[#6B5B4E]">
        Review your order and confirm your details.
      </p>

      <form onSubmit={handleSubmit} noValidate>
        <div className="mt-6 grid gap-6 lg:grid-cols-[2fr_1fr]">
          <div className="space-y-6">
            <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-[#F2E4D8]">
              <h2 className="text-lg font-bold text-[#1F1B16]">Order summary</h2>
              <ul className="mt-4 space-y-3">
                {items.map((item) => (
                  <li key={item.id} className="flex items-start justify-between gap-3 text-sm">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#1F1B16]">
                        {item.quantity}× {item.productName}
                      </p>
                      {item.selections && item.selections.length > 0 && (
                        <p className="mt-0.5 text-xs text-[#6B5B4E]">
                          {item.selections
                            .map((s) => s.optionNames?.join(", "))
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      )}
                      {item.specialInstructions && (
                        <p className="mt-0.5 text-xs italic text-[#6B5B4E]">
                          {item.specialInstructions}
                        </p>
                      )}
                    </div>
                    <span className="shrink-0 font-semibold text-[#1F1B16]">
                      {new Intl.NumberFormat("en-IN", {
                        style: "currency",
                        currency: "INR",
                        minimumFractionDigits: 2,
                      }).format(item.totalPaise / 100)}
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-[#F2E4D8]">
              <h2 className="text-lg font-bold text-[#1F1B16]">Customer information</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-sm font-medium text-[#1F1B16]">Full name</span>
                  <input
                    type="text"
                    value={form.fullName}
                    onChange={(e) => updateField("fullName", e.target.value)}
                    onBlur={() => markTouched("fullName")}
                    className={`mt-1 w-full rounded-xl border bg-[#FFF9F3] px-3 py-2 text-sm text-[#1F1B16] focus:outline-none ${
                      showError("fullName")
                        ? "border-red-500 focus:border-red-500"
                        : "border-[#E7D8C8] focus:border-[#B91C1C]"
                    }`}
                    placeholder="Jane Doe"
                  />
                  {showError("fullName") && (
                    <p className="mt-1 text-xs font-medium text-red-600">{errors.fullName}</p>
                  )}
                </label>
                <label className="block">
                  <span className="text-sm font-medium text-[#1F1B16]">Phone number</span>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => updateField("phone", e.target.value)}
                    onBlur={() => markTouched("phone")}
                    className={`mt-1 w-full rounded-xl border bg-[#FFF9F3] px-3 py-2 text-sm text-[#1F1B16] focus:outline-none ${
                      showError("phone")
                        ? "border-red-500 focus:border-red-500"
                        : "border-[#E7D8C8] focus:border-[#B91C1C]"
                    }`}
                    placeholder="+91 98765 43210"
                  />
                  {showError("phone") && (
                    <p className="mt-1 text-xs font-medium text-red-600">{errors.phone}</p>
                  )}
                </label>
                <label className="block sm:col-span-2">
                  <span className="text-sm font-medium text-[#1F1B16]">Email (optional)</span>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => updateField("email", e.target.value)}
                    onBlur={() => markTouched("email")}
                    className={`mt-1 w-full rounded-xl border bg-[#FFF9F3] px-3 py-2 text-sm text-[#1F1B16] focus:outline-none ${
                      showError("email")
                        ? "border-red-500 focus:border-red-500"
                        : "border-[#E7D8C8] focus:border-[#B91C1C]"
                    }`}
                    placeholder="jane@example.com"
                  />
                  {showError("email") && (
                    <p className="mt-1 text-xs font-medium text-red-600">{errors.email}</p>
                  )}
                </label>
              </div>
            </section>

            <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-[#F2E4D8]">
              <h2 className="text-lg font-bold text-[#1F1B16]">Fulfillment</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                {ORDER_TYPES.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => updateField("orderType", option.value)}
                    className={`rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                      form.orderType === option.value
                        ? "border-[#B91C1C] bg-[#FDE8E4] text-[#B91C1C]"
                        : "border-[#E7D8C8] bg-[#FFF9F3] text-[#1F1B16] hover:border-[#B91C1C]"
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
              {needsAddress && (
                <div className="mt-4 space-y-4">
                  <label className="block">
                    <span className="text-sm font-medium text-[#1F1B16]">Delivery address</span>
                    <textarea
                      value={form.deliveryAddress}
                      onChange={(e) => updateField("deliveryAddress", e.target.value)}
                      onBlur={() => markTouched("deliveryAddress")}
                      rows={3}
                      className={`mt-1 w-full rounded-xl border bg-[#FFF9F3] px-3 py-2 text-sm text-[#1F1B16] focus:outline-none ${
                        showError("deliveryAddress")
                          ? "border-red-500 focus:border-red-500"
                          : "border-[#E7D8C8] focus:border-[#B91C1C]"
                      }`}
                      placeholder="Street, landmark, city, pincode"
                    />
                    {showError("deliveryAddress") && (
                      <p className="mt-1 text-xs font-medium text-red-600">
                        {errors.deliveryAddress}
                      </p>
                    )}
                  </label>
                  <label className="block">
                    <span className="text-sm font-medium text-[#1F1B16]">Pincode</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={form.pincode}
                      onChange={(e) =>
                        updateField("pincode", e.target.value.replace(/\D/g, "").slice(0, 6))
                      }
                      onBlur={() => markTouched("pincode")}
                      className={`mt-1 w-full rounded-xl border bg-[#FFF9F3] px-3 py-2 text-sm text-[#1F1B16] focus:outline-none ${
                        showError("pincode")
                          ? "border-red-500 focus:border-red-500"
                          : "border-[#E7D8C8] focus:border-[#B91C1C]"
                      }`}
                      placeholder="221001"
                    />
                    {showError("pincode") && (
                      <p className="mt-1 text-xs font-medium text-red-600">{errors.pincode}</p>
                    )}
                  </label>
                </div>
              )}
            </section>

            <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-[#F2E4D8]">
              <h2 className="text-lg font-bold text-[#1F1B16]">Special instructions</h2>
              <textarea
                value={form.specialInstructions}
                onChange={(e) => updateField("specialInstructions", e.target.value)}
                onBlur={() => markTouched("specialInstructions")}
                rows={3}
                maxLength={MAX_SPECIAL}
                className={`mt-4 w-full rounded-xl border bg-[#FFF9F3] px-3 py-2 text-sm text-[#1F1B16] focus:outline-none ${
                  showError("specialInstructions")
                    ? "border-red-500 focus:border-red-500"
                    : "border-[#E7D8C8] focus:border-[#B91C1C]"
                }`}
                placeholder="Allergies, preferred delivery time, etc."
              />
              <div className="mt-1 flex items-center justify-between text-xs text-[#6B5B4E]">
                {showError("specialInstructions") ? (
                  <span className="font-medium text-red-600">{errors.specialInstructions}</span>
                ) : (
                  <span>Optional</span>
                )}
                <span>
                  {form.specialInstructions.length}/{MAX_SPECIAL}
                </span>
              </div>
            </section>
          </div>

          <div className="space-y-6">
            <CartSummary />
            <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-[#F2E4D8]">
              <h2 className="text-lg font-bold text-[#1F1B16]">Final total</h2>
              <p className="mt-2 text-2xl font-extrabold text-[#1F1B16]">
                {new Intl.NumberFormat("en-IN", {
                  style: "currency",
                  currency: "INR",
                  minimumFractionDigits: 2,
                }).format(subtotalPaise / 100)}
              </p>
              <p className="mt-1 text-xs text-[#6B5B4E]">
                Taxes and delivery charges calculated at order placement.
              </p>
            {submitError && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {submitError}
              </div>
            )}
            <button
              type="submit"
              disabled={!isValid || submitting}
              className="mt-4 w-full rounded-xl bg-[#B91C1C] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#991B1B] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? "Placing Order..." : "Place Order"}
            </button>
              {!isValid && submitted === false && (
                <p className="mt-2 text-xs text-[#6B5B4E]">
                  Complete the required fields to enable ordering.
                </p>
              )}
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};

export default CheckoutPage;
