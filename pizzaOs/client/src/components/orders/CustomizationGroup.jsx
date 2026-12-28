import { rupeesToPaise } from "../../utils/orderPricing";
import { formatInr } from "../../utils/orderFormat";

const CustomizationGroup = ({
  group,
  selectedIds,
  onToggle,
  error,
  showErrors,
  maxReached,
}) => {
  const single = group.selectionType === "single";
  const options = group.options || [];

  return (
    <fieldset className="rounded-xl border border-gray-200 p-3 sm:p-4">
      <legend className="px-1 text-sm font-semibold text-gray-900">
        {group.name}
        {group.isRequired && (
          <span className="ml-2 inline-flex items-center rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
            Required
          </span>
        )}
      </legend>

      {group.description && (
        <p className="mb-2 mt-1 text-xs text-gray-500">{group.description}</p>
      )}

      <p className="mb-3 text-xs text-gray-500">
        {single ? "Single select" : "Multiple select"} · Min{" "}
        {group.minSelections} · Max {group.maxSelections}
      </p>

      <div className="space-y-2">
        {options.map((option) => {
          const id = String(option._id);
          const selected = selectedIds.includes(id);
          const disabled =
            !option.isAvailable ||
            (group.selectionType === "multiple" && maxReached && !selected);

          return (
            <label
              key={id}
              className={`flex cursor-pointer items-start gap-3 rounded-lg border p-2.5 text-sm transition ${
                selected
                  ? "border-orange-300 bg-orange-50"
                  : "border-gray-200 bg-white"
              } ${disabled ? "cursor-not-allowed opacity-60" : "hover:border-gray-300"}`}
            >
              <input
                type={single ? "radio" : "checkbox"}
                name={`group-${group._id}`}
                checked={selected}
                disabled={disabled}
                onChange={() => onToggle(id)}
                className="mt-0.5 h-4 w-4 accent-orange-500"
              />

              <span className="flex-1">
                <span className="font-medium text-gray-900">{option.name}</span>
                {option.description && (
                  <span className="mt-0.5 block text-xs text-gray-500">
                    {option.description}
                  </span>
                )}
              </span>

              <span className="shrink-0 text-sm font-semibold text-gray-900">
                {formatInr(rupeesToPaise(option.additionalPrice ?? 0))}
              </span>

              {!option.isAvailable && (
                <span className="shrink-0 rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-semibold text-gray-500">
                  Unavailable
                </span>
              )}
            </label>
          );
        })}
      </div>

      {showErrors && error && (
        <p role="alert" className="mt-2 text-xs font-medium text-red-600">
          {error}
        </p>
      )}
    </fieldset>
  );
};

export default CustomizationGroup;