export const CART_STORAGE_KEY = "pizzaos_customer_cart";

const toPaise = (value) => Math.round((Number(value) || 0) * 100);

export const normalizeSelections = (selections) =>
  (selections || [])
    .map((selection) => ({
      groupId: String(selection.groupId),
      groupName: selection.groupName || "",
      optionIds: [...(selection.optionIds || [])]
        .map(String)
        .sort(),
      options: (selection.options || []).map((option) => ({
        id: String(option._id ?? option.id),
        name: option.name || "",
        additionalPrice: Number(option.additionalPrice) || 0,
      })),
    }))
    .sort((a, b) => a.groupId.localeCompare(b.groupId));

export const buildCartFingerprint = (productId, selections) =>
  `${productId}::${JSON.stringify(normalizeSelections(selections))}`;

export const calculateUnitPricePaise = (basePrice, selections) =>
  toPaise(basePrice) +
  normalizeSelections(selections).reduce(
    (sum, selection) =>
      sum +
      selection.options.reduce(
        (optionSum, option) => optionSum + toPaise(option.additionalPrice),
        0
      ),
    0
  );

export const calculateItemTotalPaise = (unitPricePaise, quantity) =>
  unitPricePaise * Math.max(1, Math.min(99, Number(quantity) || 1));

export const calculateCartSubtotalPaise = (items) =>
  (items || []).reduce(
    (sum, item) => sum + (Number(item.itemTotalPaise) || 0),
    0
  );

export const calculateCartCount = (items) =>
  (items || []).reduce(
    (sum, item) => sum + (Number(item.quantity) || 0),
    0
  );

export const paiseToRupees = (paise) => (Number(paise) || 0) / 100;

export const formatRupees = (rupees) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(rupees) || 0);