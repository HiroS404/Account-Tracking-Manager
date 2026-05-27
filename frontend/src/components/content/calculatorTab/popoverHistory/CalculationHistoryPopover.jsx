import React, { useState, useRef, useEffect } from "react";

const peso = (n) =>
  "₱" + new Intl.NumberFormat("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);

export default function CalculationHistoryPopover({ history = [], onDelete }) {
  const [open, setOpen]             = useState(false);
  const [expandedId, setExpandedId] = useState(null);
  const containerRef                = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target))
        setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const toggleExpand = (id) =>
    setExpandedId(prev => prev === id ? null : id);

  return (
    <div ref={containerRef} className="relative">

      {/* Trigger Button */}
      <button
        onClick={() => setOpen(v => !v)}
        className={`w-10 h-10 rounded-2xl border flex items-center justify-center transition-all duration-150 ${
          open
            ? "border-rose-300 bg-rose-50 text-rose-500"
            : "border-slate-200 bg-white text-slate-400 hover:border-rose-200 hover:text-rose-400"
        }`}
      >
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 3v5h5" />
          <path d="M3.05 13A9 9 0 1 0 6 5.3L3 8" />
          <path d="M12 7v5l4 2" />
        </svg>
      </button>

      {/* Popover Panel */}
      {open && (
        <div
          className="absolute right-0 top-12 z-50 w-96 bg-white rounded-2xl border border-slate-100 shadow-xl overflow-hidden"
          style={{ animation: "popIn 0.18s cubic-bezier(0.34, 1.56, 0.64, 1) both" }}
        >
          <style>{`
            @keyframes popIn {
              from { opacity: 0; transform: scale(0.92) translateY(-6px); }
              to   { opacity: 1; transform: scale(1) translateY(0); }
            }
          `}</style>

          {/* Header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#f43f5e" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 3v5h5" /><path d="M3.05 13A9 9 0 1 0 6 5.3L3 8" /><path d="M12 7v5l4 2" />
              </svg>
              <span className="text-[10px] font-black tracking-[0.18em] uppercase text-slate-800">
                Calculation History
              </span>
            </div>
            <span className="text-[10px] font-bold text-slate-400">
              {history.length} saved
            </span>
          </div>

          {/* Content */}
          <div className="max-h-[420px] overflow-y-auto">
            {history.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 gap-2">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#e2e8f0" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 3v5h5" /><path d="M3.05 13A9 9 0 1 0 6 5.3L3 8" /><path d="M12 7v5l4 2" />
                </svg>
                <p className="text-[10px] font-semibold text-slate-400 tracking-wide">
                  No saved calculations yet.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-50">
                {history.map((item, i) => {
                  const id = item.calc_id || i;
                  const isExpanded = expandedId === id;
                  return (
                    <li key={id} className="transition-colors">

                      {/* ── Main Row ── */}
                      <div
                        className="flex items-center justify-between px-5 py-3.5 hover:bg-slate-50 cursor-pointer group transition-colors"
                        onClick={() => toggleExpand(id)}
                      >
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          {/* Chevron */}
                          <svg
                            width="12" height="12" viewBox="0 0 24 24" fill="none"
                            stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                            className={`flex-shrink-0 transition-transform duration-200 ${isExpanded ? 'rotate-90' : ''}`}
                          >
                            <path d="M9 18l6-6-6-6" />
                          </svg>
                          <div className="min-w-0">
                            <p className="text-[11px] font-bold text-slate-700 group-hover:text-slate-900 transition-colors truncate">
                              {item.name}
                            </p>
                            <p className="text-[9px] font-medium text-slate-400 mt-0.5 tracking-wide">
                              {item.date}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 ml-3 flex-shrink-0">
                          <div className="text-right">
                            <p className="text-[11px] font-black tabular-nums text-emerald-500">
                              {peso(item.basicSalary)}
                            </p>
                            <p className="text-[9px] font-medium text-slate-400 mt-0.5">MONTHLY BASIC SALARY</p>
                          </div>

                          {/* Delete button */}
                          {onDelete && (
                            <button
                              onClick={(e) => { e.stopPropagation(); onDelete(item.calc_id); }}
                              className="opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded-lg hover:bg-red-50 text-slate-300 hover:text-red-400"
                              title="Delete"
                            >
                              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <polyline points="3 6 5 6 21 6" />
                                <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
                                <path d="M10 11v6M14 11v6" />
                                <path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2" />
                              </svg>
                            </button>
                          )}
                        </div>
                      </div>

                      {/* ── Expanded Details ── */}
                      {isExpanded && (
                        <div className="px-5 pb-4 bg-slate-50 border-t border-slate-100">
                          <div className="mt-3 rounded-xl border border-slate-100 bg-white overflow-hidden">
                            {[
                              { label: 'Client Budget',         value: peso(item.clientBudget ?? 0),            color: 'text-slate-700'  },
                              { label: 'Net Pay',               value: peso(item.netPay ?? 0),                  color: 'text-emerald-500'},
                              { label: 'Employee Deductions',         value: peso(item.employeeDeductions ?? 0),            color: 'text-rose-500'   },
                              { label: 'Employer Deductions',         value: peso(item.employerDeductions ?? 0),            color: 'text-blue-600'   },
                              
                              { label: 'Margin Peso',           value: peso(item.marginPeso ?? 0),              color: 'text-rose-500'   },
                              { label: 'Margin %',              value: `${(item.marginPct ?? 0).toFixed(2)}%`,  color: 'text-rose-500'   },
                              { 
  label: 'Pag-IBIG MP2 Savings', 
  // If enabled, show the amount (formatted); if disabled, show 'OFF'
  value: item.mp2Enabled 
    ? `₱${item.mp2Amount.toLocaleString()}` 
    : 'OFF', 
  
  // Keep the color logic or make it conditional based on the amount
  color: item.mp2Enabled ? 'text-emerald-500' : 'text-slate-400' 
},
                            ].map(({ label, value, color }) => (
                              <div key={label} className="flex justify-between items-center px-4 py-2.5 border-b border-slate-50 last:border-0">
                                <span className="text-[9px] font-bold tracking-[0.14em] uppercase text-slate-400">
                                  {label}
                                </span>
                                <span className={`text-[11px] font-black tabular-nums ${color}`}>
                                  {value}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}