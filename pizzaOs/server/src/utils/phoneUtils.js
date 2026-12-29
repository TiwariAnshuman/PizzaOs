// Normalize an Indian mobile number to a 10-digit string starting with 6-9.
// Handles: +919876543210, 919876543210, 09876543210, 98765 43210, +91 98765 43210
export const normalizePhone = (value) => {
  if (value == null) return "";
  const digits = String(value).replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  return digits;
};

// Validate an already-normalized 10-digit Indian mobile number.
export const isValidIndianMobile = (value) => {
  const normalized = normalizePhone(value);
  return /^[6-9]\d{9}$/.test(normalized);
};
