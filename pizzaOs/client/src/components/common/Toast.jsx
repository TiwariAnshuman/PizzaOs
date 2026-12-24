
import { useEffect } from "react";
import {
  CheckCircle,
  AlertCircle,
  X,
} from "lucide-react";

const Toast = ({
  type = "success",
  message,
  onClose,
  duration = 4000,
}) => {
  useEffect(() => {
    if (!message || !duration) return;

    const timer = setTimeout(() => {
      onClose?.();
    }, duration);

    return () => clearTimeout(timer);
  }, [message, duration, onClose]);

  if (!message) return null;

  const isSuccess = type === "success";

  return (
    <div
      role={isSuccess ? "status" : "alert"}
      aria-live={isSuccess ? "polite" : "assertive"}
      className={`flex items-start justify-between gap-3 rounded-xl border p-4 shadow-sm ${
        isSuccess
          ? "border-green-200 bg-green-50 text-green-800"
          : "border-red-200 bg-red-50 text-red-800"
      }`}
    >
      <div className="flex items-start gap-3">
        {isSuccess ? (
          <CheckCircle
            size={20}
            className="mt-0.5 shrink-0"
          />
        ) : (
          <AlertCircle
            size={20}
            className="mt-0.5 shrink-0"
          />
        )}

        <p className="text-sm font-medium leading-5">
          {message}
        </p>
      </div>

      <button
        type="button"
        onClick={onClose}
        aria-label="Dismiss notification"
        className="shrink-0 rounded-md p-1 transition hover:bg-black/5"
      >
        <X size={17} />
      </button>
    </div>
  );
};

export default Toast;
