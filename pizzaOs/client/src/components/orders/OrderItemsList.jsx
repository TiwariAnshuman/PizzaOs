import { formatInr } from "../../utils/orderFormat";

const OrderItemsList = ({ items }) => {
  const list = Array.isArray(items) ? items : [];

  if (list.length === 0) {
    return (
      <p className="text-sm text-gray-500">No items recorded for this order.</p>
    );
  }

  return (
    <div className="space-y-3">
      {list.map((item, index) => (
        <div
          key={item._id || `${item.itemName}-${index}`}
          className="rounded-lg border border-gray-100 bg-gray-50/60 p-3"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-gray-900">
                {item.itemName}
              </p>
              <p className="mt-0.5 text-xs text-gray-500">
                Qty {item.quantity} × {formatInr(item.unitPrice)}
              </p>

              {item.selectedCustomizations?.length > 0 && (
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {item.selectedCustomizations.map(
                    (customization, customizationIndex) => (
                      <span
                        key={`${customization.optionId}-${customizationIndex}`}
                        className="rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-gray-600 ring-1 ring-inset ring-gray-200"
                      >
                        +{customization.optionName}
                      </span>
                    )
                  )}
                </div>
              )}

              {item.specialInstructions && (
                <p className="mt-1.5 text-xs italic text-gray-500">
                  “{item.specialInstructions}”
                </p>
              )}
            </div>

            <p className="shrink-0 text-sm font-semibold text-gray-900">
              {formatInr(item.itemTotal)}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
};

export default OrderItemsList;