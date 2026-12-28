export const rupeesToPaise = (value) => {
  const amount = Number(value);

  if (!Number.isFinite(amount)) return 0;

  return Math.round(amount * 100);
};

const normalizeOptionIds = (optionIds) =>
  [...new Set((optionIds || []).map(String))].sort();

const normalizeCustomizations = (customizations) =>
  (customizations || [])
    .map((customization) => ({
      groupId: String(customization.groupId),
      groupName: customization.groupName || "",
      optionIds: normalizeOptionIds(customization.optionIds),
      options: (customization.options || [])
        .map((option) => ({
          _id: String(option._id ?? option.id),
          name: option.name || "",
          additionalPricePaise: rupeesToPaise(option.additionalPrice ?? 0),
          isAvailable: option.isAvailable !== false,
        }))
        .filter((option) => option._id),
    }))
    .sort((left, right) => left.groupId.localeCompare(right.groupId));

export const buildCartLine = ({
  menuItem,
  customizations,
  quantity = 1,
  specialInstructions = "",
}) => {
  if (!menuItem?._id) {
    throw new Error("A menu item is required to add to the cart.");
  }

  const resolved = normalizeCustomizations(customizations);
  const basePricePaise = rupeesToPaise(menuItem.price ?? 0);
  const customizationPricePaise = resolved.reduce(
    (sum, customization) =>
      sum +
      customization.options.reduce(
        (optionSum, option) => optionSum + option.additionalPricePaise,
        0
      ),
    0
  );
  const unitPricePaise = basePricePaise + customizationPricePaise;
  const safeQuantity = Math.min(99, Math.max(1, Math.floor(Number(quantity) || 1)));
  const optionKey = resolved
    .map((customization) => `${customization.groupId}:${customization.optionIds.join(",")}`)
    .join("|");

  const unavailableReason =
    menuItem.isActive === false
      ? "This item is no longer available."
      : menuItem.isAvailable === false
        ? "This item is currently unavailable."
        : "";

  return {
    key: `${menuItem._id}:${optionKey}`,
    menuItemId: String(menuItem._id),
    name: menuItem.name,
    imageUrl: menuItem.imageUrl || null,
    basePricePaise,
    customizations: resolved,
    customizationPricePaise,
    unitPricePaise,
    quantity: safeQuantity,
    itemTotalPaise: unitPricePaise * safeQuantity,
    specialInstructions: String(specialInstructions || "").trim(),
    available: unavailableReason === "",
    unavailableReason,
  };
};

export const calculateCartTotals = (cart, discountPaise = 0) => {
  const subtotal = (cart || []).reduce(
    (sum, line) => sum + (Number(line.itemTotalPaise) || 0),
    0
  );
  const discount = Math.max(
    0,
    Math.min(Math.round(Number(discountPaise) || 0), subtotal)
  );

  return {
    subtotal,
    discount,
    estimatedTotal: subtotal - discount,
  };
};

export const describeCustomizations = (customizations) => {
  const list = customizations || [];

  if (list.length === 0) return "No customizations";

  return list
    .map((customization) => {
      const optionNames = (customization.options || [])
        .map((option) => option.name)
        .filter(Boolean)
        .join(", ");

      return optionNames
        ? `${customization.groupName || "Customization"}: ${optionNames}`
        : customization.groupName || "Customization";
    })
    .join("; ");
};

export const syncCartWithMenu = (cart, menuItems) => {
  const menuById = new Map(
    (menuItems || []).map((item) => [String(item._id), item])
  );

  let hasChanges = false;

  const nextCart = (cart || []).map((line) => {
    const currentItem = menuById.get(line.menuItemId);

    if (!currentItem) {
      hasChanges = true;

      return {
        ...line,
        available: false,
        unavailableReason: "This item is no longer available on the menu.",
      };
    }

    const groupsById = new Map(
      (currentItem.customizationGroups || []).map((group) => [
        String(group._id),
        group,
      ])
    );

    let customizationPricePaise = 0;
    let optionsValid = true;
    let optionUnavailable = false;

    const customizations = (line.customizations || []).map((customization) => {
      const group = groupsById.get(customization.groupId);

      if (!group) {
        optionsValid = false;

        return {
          ...customization,
          optionIds: [],
          options: [],
        };
      }

      const optionsById = new Map(
        (group.options || []).map((option) => [String(option._id), option])
      );

      const options = customization.optionIds
        .map((optionId) => optionsById.get(String(optionId)))
        .filter(Boolean)
        .map((option) => ({
          _id: String(option._id),
          name: option.name,
          additionalPricePaise: rupeesToPaise(option.additionalPrice ?? 0),
          isAvailable: option.isAvailable !== false,
        }));

      if (options.length !== customization.optionIds.length) {
        optionsValid = false;
      }

      if (options.some((option) => option.isAvailable === false)) {
        optionUnavailable = true;
      }

      customizationPricePaise += options.reduce(
        (sum, option) => sum + option.additionalPricePaise,
        0
      );

      return {
        ...customization,
        optionIds: options.map((option) => option._id),
        options,
      };
    });

    const basePricePaise = rupeesToPaise(currentItem.price ?? 0);
    const unitPricePaise = basePricePaise + customizationPricePaise;
    const itemTotalPaise = unitPricePaise * (Number(line.quantity) || 1);
    const available =
      currentItem.isActive !== false &&
      currentItem.isAvailable !== false &&
      optionsValid &&
      !optionUnavailable;

    if (
      basePricePaise !== line.basePricePaise ||
      customizationPricePaise !== line.customizationPricePaise ||
      itemTotalPaise !== line.itemTotalPaise ||
      !available
    ) {
      hasChanges = true;
    }

    return {
      ...line,
      basePricePaise,
      customizations,
      customizationPricePaise,
      unitPricePaise,
      itemTotalPaise,
      available,
      unavailableReason: available
        ? ""
        : currentItem.isActive === false || currentItem.isAvailable === false
          ? "This item is currently unavailable."
          : optionsValid
            ? "A selected customization option is no longer available."
            : "A selected customization is no longer available.",
    };
  });

  return { cart: nextCart, hasChanges };
};