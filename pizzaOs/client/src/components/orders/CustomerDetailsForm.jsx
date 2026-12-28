import { useState } from "react";
import { MapPin, Phone, User } from "lucide-react";

const CustomerDetailsForm = ({
  orderType,
  values,
  errors,
  onChange,
  showErrors,
}) => {
  const [touched, setTouched] = useState({});

  const update = (field, value) => {
    onChange(field, value);
    setTouched((current) => ({ ...current, [field]: true }));
  };

  const blur = (field) =>
    setTouched((current) => ({ ...current, [field]: true }));

  const showError = (field) =>
    Boolean(touched[field] || showErrors) && Boolean(errors[field]);

  const delivery = orderType === "DELIVERY";

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
      <h2 className="text-base font-bold text-gray-900">Customer information</h2>
      <p className="mt-1 text-xs text-gray-500">
        {delivery
          ? "We need these details to prepare and deliver the order."
          : "Optional for dine-in and takeaway. We only collect what is needed."}
      </p>

      <div className="mt-4 space-y-4">
        <div>
          <label
            htmlFor="customer-name"
            className="mb-1.5 block text-sm font-medium text-gray-700"
          >
            Customer name
            {delivery && <span className="text-red-500"> *</span>}
            {!delivery && (
              <span className="ml-1 text-xs font-normal text-gray-400">
                (optional)
              </span>
            )}
          </label>
          <div className="relative">
            <User
              size={17}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              id="customer-name"
              type="text"
              value={values.name}
              onChange={(event) => update("name", event.target.value)}
              onBlur={() => blur("name")}
              autoComplete="name"
              aria-invalid={showError("name")}
              aria-describedby={showError("name") ? "customer-name-error" : undefined}
              placeholder="Full name"
              className={`w-full rounded-lg border bg-white py-2.5 pl-10 pr-3 text-sm outline-none transition focus:ring-2 ${
                showError("name")
                  ? "border-red-300 focus:border-red-400 focus:ring-red-100"
                  : "border-gray-200 focus:border-orange-500 focus:ring-orange-100"
              }`}
            />
          </div>
          {showError("name") && (
            <p id="customer-name-error" className="mt-1.5 text-xs font-medium text-red-600">
              {errors.name}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="customer-phone"
            className="mb-1.5 block text-sm font-medium text-gray-700"
          >
            Phone number
            {delivery && <span className="text-red-500"> *</span>}
            {!delivery && (
              <span className="ml-1 text-xs font-normal text-gray-400">
                (optional)
              </span>
            )}
          </label>
          <div className="relative">
            <Phone
              size={17}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              id="customer-phone"
              type="tel"
              inputMode="tel"
              value={values.phone}
              onChange={(event) => update("phone", event.target.value)}
              onBlur={() => blur("phone")}
              autoComplete="tel"
              aria-invalid={showError("phone")}
              aria-describedby={showError("phone") ? "customer-phone-error" : undefined}
              placeholder="9876543210"
              className={`w-full rounded-lg border bg-white py-2.5 pl-10 pr-3 text-sm outline-none transition focus:ring-2 ${
                showError("phone")
                  ? "border-red-300 focus:border-red-400 focus:ring-red-100"
                  : "border-gray-200 focus:border-orange-500 focus:ring-orange-100"
              }`}
            />
          </div>
          {showError("phone") && (
            <p id="customer-phone-error" className="mt-1.5 text-xs font-medium text-red-600">
              {errors.phone}
            </p>
          )}
        </div>

        {delivery && (
          <div>
            <label
              htmlFor="customer-address"
              className="mb-1.5 block text-sm font-medium text-gray-700"
            >
              Delivery address <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <MapPin
                size={17}
                className="pointer-events-none absolute left-3 top-3 text-gray-400"
              />
              <textarea
                id="customer-address"
                value={values.address}
                onChange={(event) => update("address", event.target.value)}
                onBlur={() => blur("address")}
                autoComplete="street-address"
                rows={2}
                aria-invalid={showError("address")}
                aria-describedby={showError("address") ? "customer-address-error" : undefined}
                placeholder="Street, area, city and landmarks"
                className={`w-full resize-y rounded-lg border bg-white py-2.5 pl-10 pr-3 text-sm outline-none transition focus:ring-2 ${
                  showError("address")
                    ? "border-red-300 focus:border-red-400 focus:ring-red-100"
                    : "border-gray-200 focus:border-orange-500 focus:ring-orange-100"
                }`}
              />
            </div>
            {showError("address") && (
              <p id="customer-address-error" className="mt-1.5 text-xs font-medium text-red-600">
                {errors.address}
              </p>
            )}
          </div>
        )}

        {!delivery && (
          <p className="rounded-lg bg-gray-50 px-3 py-2.5 text-xs leading-5 text-gray-500">
            {orderType === "DINE_IN"
              ? "Table numbers are not supported by the current order API, so dine-in orders are created without a table number."
              : "Name and phone are optional for takeaway, but help the team locate and contact the customer."}
          </p>
        )}
      </div>
    </section>
  );
};

export default CustomerDetailsForm;