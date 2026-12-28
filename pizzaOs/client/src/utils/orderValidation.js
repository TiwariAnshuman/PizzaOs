import { formatInr } from "./orderFormat";

const PHONE_PATTERN = /^\d{7,15}$/;

export const validateCustomer = (orderType, customer) => {
  const errors = {};
  const name = String(customer?.name || "").trim();
  const phone = String(customer?.phone || "").trim();
  const address = String(customer?.address || "").trim();
  const phoneDigits = phone.replace(/\D/g, "");

  const nameInvalid = name.length > 0 && name.length < 2;
  const phoneInvalid =
    phone.length > 0 && (!PHONE_PATTERN.test(phoneDigits) || phoneDigits.length < 7);

  if (orderType === "DELIVERY") {
    if (!name) errors.name = "Customer name is required for delivery.";
    else if (nameInvalid) errors.name = "Name must be at least 2 characters.";

    if (!phone) errors.phone = "Phone number is required for delivery.";
    else if (phoneInvalid) errors.phone = "Enter a valid phone number (7–15 digits).";

    if (!address) errors.address = "Delivery address is required.";
    else if (address.length < 6) errors.address = "Enter a complete delivery address.";
  } else {
    if (nameInvalid) errors.name = "Name must be at least 2 characters.";
    if (phoneInvalid) errors.phone = "Enter a valid phone number (7–15 digits).";
  }

  return { errors, valid: Object.keys(errors).length === 0 };
};

export const validateDiscount = (value, subtotalPaise) => {
  const trimmed = String(value ?? "").trim();

  if (trimmed === "") return { paise: 0, error: "" };

  if (!/^\d*(\.\d{1,2})?$/.test(trimmed) || trimmed === ".") {
    return { paise: 0, error: "Enter a valid discount amount in INR." };
  }

  const paise = Math.round(Number(trimmed) * 100);

  if (paise > subtotalPaise) {
    return {
      paise,
      error: `Discount cannot exceed the subtotal (${formatInr(subtotalPaise)}).`,
    };
  }

  return { paise, error: "" };
};