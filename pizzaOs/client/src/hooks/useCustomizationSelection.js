import { useMemo, useState } from "react";

const activeGroups = (groups) =>
  (groups || []).filter(
    (group) => group.isActive !== false && (group.options || []).length > 0
  );

export const useCustomizationSelection = (groups) => {
  const active = useMemo(() => activeGroups(groups), [groups]);
  const [selections, setSelections] = useState({});
  const [showErrors, setShowErrors] = useState(false);

  const errors = useMemo(() => {
    const nextErrors = {};

    active.forEach((group) => {
      const groupId = String(group._id);
      const selected = selections[groupId] || [];
      const min = Math.max(0, Number(group.minSelections) || 0);
      const max = Math.max(1, Number(group.maxSelections) || 1);

      if (selected.length < min) {
        nextErrors[groupId] =
          min === 1
            ? `Select an option for ${group.name}.`
            : `Select at least ${min} options for ${group.name}.`;
      } else if (selected.length > max) {
        nextErrors[groupId] =
          max === 1
            ? `Select only one option for ${group.name}.`
            : `Select at most ${max} options for ${group.name}.`;
      }
    });

    return nextErrors;
  }, [active, selections]);

  const isValid = Object.keys(errors).length === 0;

  const isOptionSelected = (group, optionIdValue) =>
    (selections[String(group._id)] || []).includes(String(optionIdValue));

  const toggleOption = (group, optionIdValue) => {
    const groupId = String(group._id);
    const current = selections[groupId] || [];
    const optionIdString = String(optionIdValue);
    const max = Math.max(1, Number(group.maxSelections) || 1);

    if (current.includes(optionIdString)) {
      setSelections((previous) => ({
        ...previous,
        [groupId]: current.filter((id) => id !== optionIdString),
      }));
      return;
    }

    if (current.length >= max) return;

    const next =
      group.selectionType === "single"
        ? [optionIdString]
        : [...current, optionIdString];

    setSelections((previous) => ({
      ...previous,
      [groupId]: next,
    }));
  };

  const buildSelections = () =>
    active
      .filter((group) => (selections[String(group._id)] || []).length > 0)
      .map((group) => {
        const selectedIds = selections[String(group._id)] || [];

        return {
          groupId: String(group._id),
          groupName: group.name,
          optionIds: selectedIds,
          options: selectedIds
            .map((id) =>
              (group.options || []).find(
                (option) => String(option?._id ?? option?.id) === id
              )
            )
            .filter(Boolean),
        };
      });

  const reset = () => {
    setSelections({});
    setShowErrors(false);
  };

  return {
    groups: active,
    selections,
    errors,
    isValid,
    showErrors,
    setShowErrors,
    isOptionSelected,
    toggleOption,
    buildSelections,
    reset,
  };
};