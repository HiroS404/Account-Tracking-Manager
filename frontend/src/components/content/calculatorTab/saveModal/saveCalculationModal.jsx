import React, { useState, useEffect, useRef } from "react";

const peso = (n) =>
  "₱" +
  new Intl.NumberFormat("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);

export default function SaveCalculationModal({
  isOpen,
  onClose,
  onConfirm,
  basicSalary,
  netTakeHome,
}) {
  const [fileName, setFileName]   = useState("");
  const [success,  setSuccess]    = useState(false);
  const [saving,   setSaving]     = useState(false);
  const inputRef                  = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
    } else {
      // Reset everything when modal closes
      setFileName("");
      setSuccess(false);
      setSaving(false);
    }
  }, [isOpen]);

  const handleConfirm = async () => {
    if (!fileName.trim()) return;
    setSaving(true);
    try {
      await onConfirm?.(fileName.trim());
      setSuccess(true);  // ← switch to success view
    } catch {
      // onConfirm failed — stay on form
    } finally {
      setSaving(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !success) handleConfirm();
    if (e.key === "Escape") onClose?.();
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ backgroundColor: "rgba(15, 23, 42, 0.45)", backdropFilter: "blur(4px)" }}
      onClick={(e) => e.target === e.currentTarget && onClose?.()}
    >
      <div
        className="bg-white rounded-3xl shadow-2xl w-full max-w-sm mx-4 overflow-hidden"
        style={{ animation: "modalIn 0.22s cubic-bezier(0.34, 1.56, 0.64, 1) both" }}
      >
        <style>{`
          @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&display=swap');
          @keyframes modalIn {
            from { opacity: 0; transform: scale(0.92) translateY(12px); }
            to   { opacity: 1; transform: scale(1) translateY(0); }
          }
          @keyframes successPop {
            from { opacity: 0; transform: scale(0.7); }
            to   { opacity: 1; transform: scale(1); }
          }
          .save-modal * { font-family: 'DM Sans', sans-serif; }
          .save-input:focus {
            outline: none;
            border-color: #6ee7b7;
            box-shadow: 0 0 0 3px rgba(110, 231, 183, 0.18);
          }
          .confirm-btn:not(:disabled):hover { background: #d1fae5; border-color: #34d399; }
          .confirm-btn:disabled { opacity: 0.45; cursor: not-allowed; }
          .cancel-btn:hover { background: #f8fafc; }
          .success-icon { animation: successPop 0.35s cubic-bezier(0.34, 1.56, 0.64, 1) both; }
        `}</style>

        <div className="save-modal p-7">

          {/* ── SUCCESS VIEW ─────────────────────────────────────────── */}
          {success ? (
            <div className="flex flex-col items-center text-center py-4">
              {/* Animated checkmark */}
              <div
                className="success-icon w-20 h-20 rounded-full flex items-center justify-center mb-5"
                style={{ backgroundColor: "#ecfdf5", border: "2px solid #a7f3d0" }}
              >
                <svg width="36" height="36" viewBox="0 0 24 24" fill="none"
                  stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 6L9 17l-5-5" />
                </svg>
              </div>

              <h2 className="text-[18px] font-black tracking-[0.06em] uppercase text-slate-900 mb-1">
                Saved!
              </h2>
              <p className="text-[10px] font-bold tracking-[0.15em] uppercase text-slate-400 mb-1">
                Calculation archived successfully
              </p>
              <p className="text-[12px] font-semibold text-slate-600 mt-1 mb-6">
                "{fileName}"
              </p>

              {/* Snapshot */}
              <div
                className="w-full rounded-2xl px-5 py-4 mb-6 text-left"
                style={{ background: "#f8fafc", border: "1.5px solid #f1f5f9" }}
              >
                <div className="flex justify-between items-center py-2.5 border-b" style={{ borderColor: "#f1f5f9" }}>
                  <span className="text-[9px] font-black tracking-[0.18em] uppercase" style={{ color: "#94a3b8" }}>
                    Basic Salary
                  </span>
                  <span className="text-[13px] font-black tabular-nums" style={{ color: "#0f172a" }}>
                    {peso(basicSalary)}
                  </span>
                </div>
                <div className="flex justify-between items-center pt-2.5">
                  <span className="text-[9px] font-black tracking-[0.18em] uppercase" style={{ color: "#94a3b8" }}>
                    Net Take-Home
                  </span>
                  <span className="text-[13px] font-black tabular-nums" style={{ color: "#10b981" }}>
                    {peso(netTakeHome)}
                  </span>
                </div>
              </div>

              <button
                onClick={onClose}
                className="w-full py-3.5 rounded-2xl text-[10px] font-black tracking-[0.15em] uppercase transition-all duration-150"
                style={{
                  color: "#065f46",
                  border: "1.5px solid #a7f3d0",
                  background: "#ecfdf5",
                }}
              >
                Done
              </button>
            </div>

          ) : (
            /* ── SAVE FORM VIEW ──────────────────────────────────────── */
            <>
              {/* Header */}
              <div className="flex items-center gap-4 mb-7">
                <div
                  className="w-14 h-14 rounded-2xl flex items-center justify-center flex-shrink-0"
                  style={{ backgroundColor: "#ecfdf5", border: "1.5px solid #a7f3d0" }}
                >
                  <svg width="26" height="26" viewBox="0 0 24 24"
                    fill="none" stroke="#10b981" strokeWidth="1.8"
                    strokeLinecap="round" strokeLinejoin="round">
                    <path d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3" />
                    <path d="M15 3H9a1 1 0 00-1 1v5h8V4a1 1 0 00-1-1z" />
                    <path d="M12 13v4M10 15h4" />
                  </svg>
                </div>
                <div>
                  <h2
                    className="text-[17px] font-black tracking-[0.08em] uppercase"
                    style={{ color: "#0f172a", letterSpacing: "0.07em" }}
                  >
                    Save Calculation
                  </h2>
                  <p
                    className="text-[9px] font-bold tracking-[0.18em] uppercase mt-0.5"
                    style={{ color: "#94a3b8" }}
                  >
                    Archive This Payroll Scenario
                  </p>
                </div>
              </div>

              {/* File Name Input */}
              <div className="mb-5">
                <label
                  className="block text-[9px] font-black tracking-[0.18em] uppercase mb-2"
                  style={{ color: "#64748b" }}
                >
                  File Name
                </label>
                <input
                  ref={inputRef}
                  type="text"
                  value={fileName}
                  onChange={(e) => setFileName(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="e.g. Senior Dev - Q1 2024"
                  className="save-input w-full rounded-2xl px-5 py-3.5 text-[13px] font-semibold transition-all duration-200"
                  style={{
                    border: "1.5px solid #e2e8f0",
                    color: "#0f172a",
                    background: "#f8fafc",
                  }}
                />
              </div>

              {/* Snapshot Card */}
              <div
                className="rounded-2xl px-5 py-4 mb-7"
                style={{ background: "#f8fafc", border: "1.5px solid #f1f5f9" }}
              >
                <div className="flex justify-between items-center py-2.5 border-b" style={{ borderColor: "#f1f5f9" }}>
                  <span className="text-[9px] font-black tracking-[0.18em] uppercase" style={{ color: "#94a3b8" }}>
                    Basic Salary
                  </span>
                  <span className="text-[13px] font-black tabular-nums" style={{ color: "#0f172a" }}>
                    {peso(basicSalary)}
                  </span>
                </div>
                <div className="flex justify-between items-center pt-2.5">
                  <span className="text-[9px] font-black tracking-[0.18em] uppercase" style={{ color: "#94a3b8" }}>
                    Net Take-Home
                  </span>
                  <span className="text-[13px] font-black tabular-nums" style={{ color: "#10b981" }}>
                    {peso(netTakeHome)}
                  </span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-3">
                <button
                  onClick={onClose}
                  className="cancel-btn flex-1 py-3.5 rounded-2xl text-[10px] font-black tracking-[0.15em] uppercase transition-colors duration-150"
                  style={{ color: "#64748b", border: "1.5px solid #e2e8f0", background: "white" }}
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirm}
                  disabled={!fileName.trim() || saving}
                  className="confirm-btn flex-[1.6] py-3.5 rounded-2xl text-[10px] font-black tracking-[0.15em] uppercase transition-all duration-150"
                  style={{ color: "#065f46", border: "1.5px solid #a7f3d0", background: "#ecfdf5" }}
                >
                  {saving ? "Saving..." : "Confirm Save"}
                </button>
              </div>
            </>
          )}

        </div>
      </div>
    </div>
  );
}