import React from "react";
import { Check, X } from "lucide-react";

/**
 * Toast
 *
 * Small transient message used for confirmations and errors. `role="alert"`
 * makes errors announce immediately to screen readers; successes use the
 * quieter `role="status"`.
 *
 * Props
 *   message   text to show (renders nothing when empty)
 *   error     true for an error style/announcement
 *   onDismiss called by the close button
 */
export default function Toast({ message, error, onDismiss }) {
  if (!message) return null;
  return (
    <div
      className={`toast ${error ? "toast-error" : ""} fixed bottom-[25px] left-1/2 -translate-x-1/2 z-[150] flex gap-[10px] items-center bg-[#2e4e39] text-white p-[15px_18px] rounded-[8px] shadow-md text-[14px] max-w-[calc(100vw-32px)]`}
      role={error ? "alert" : "status"}
    >
      {error ? <X size={18} /> : <Check size={18} />}
      {message}
      <button aria-label="Dismiss notification" onClick={onDismiss}>
        <X size={16} />
      </button>
    </div>
  );
}
