  import React, { useState, useEffect } from "react";
  import SaveCalculationModal from "../calculatorTab/saveModal/saveCalculationModal";

  const peso = (n) =>
    "₱" + new Intl.NumberFormat("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);

  // ─── Shared Hero Section ──────────────────────────────────────────────────────
  export function SalaryInputSection({
    salary, setSalary,
    clientBudget, setClientBudget,
    mp2Enabled, setMp2Enabled,
    mp2Amount,  setMp2Amount,
    payroll,
    onSave,
    saving = false,
    compact = false,
  }) {
    const MAX_SALARY = 9_000_000_000;
    const salaryPct = Math.min(100, Math.max(0, (salary / MAX_SALARY) * 100));

    const [saveModalOpen, setSaveModalOpen] = useState(false);
    const [mp2Draft, setMp2Draft] = useState(String(mp2Amount > 0 ? mp2Amount : 500));

    useEffect(() => {
      if (mp2Enabled && mp2Amount > 0) {
        setMp2Draft(String(mp2Amount));
      }
    }, [mp2Amount, mp2Enabled]);

    const handleSalaryText = (e) => {
      const raw = e.target.value.replace(/[^0-9]/g, "");
      const val = parseInt(raw, 10);
      if (!isNaN(val)) setSalary(Math.min(MAX_SALARY, val));
      else if (raw === "") setSalary(0);
    };

    const handleMp2Toggle = () => {
      const next = !mp2Enabled;
      setMp2Enabled(next);
      if (!next) {
        setMp2Amount(0);
      } else {
        const restored = Math.max(parseInt(mp2Draft, 10) || 500, 500);
        setMp2Draft(String(restored));
        setMp2Amount(restored);
      }
    };

    const handleMp2Change = (e) => {
      const raw = e.target.value.replace(/[^0-9]/g, "");
      setMp2Draft(raw); // always update the display

      const val = parseInt(raw, 10);
      if (!isNaN(val) && val >= 500) {
        // ✅ Only send to payroll engine when value meets the minimum
        setMp2Amount(val);
      }
      // below 500 or empty → do nothing, payroll keeps last valid value
    };

    const handleMp2Blur = () => {
      // Safety net: enforce minimum when user leaves the field
      const val = parseInt(mp2Draft, 10);
      const clamped = isNaN(val) || val < 500 ? 500 : val;
      setMp2Draft(String(clamped));
      setMp2Amount(clamped);
    };

    return (
      <div className={`bg-white rounded-2xl border border-slate-100 shadow-sm ${compact ? "p-5 mb-4" : "p-7 mb-6"}`}>
        <div className="flex gap-6 items-start">

          {/* Left: salary + slider + MP2 row */}
          <div className="flex-1 min-w-0">
            <p className="text-[9px] font-bold tracking-[0.22em] uppercase text-slate-400 mb-2">
              Monthly Basic Salary
            </p>
            <div className="flex items-baseline gap-1.5 mb-1">
              <span className="text-slate-300 text-xl font-light">₱</span>
              <input
                type="text"
                inputMode="numeric"
                value={salary === 0 ? "" : salary.toLocaleString("en-PH")}
                onChange={handleSalaryText}
                className={`font-bold text-slate-900 bg-transparent border-none outline-none tracking-tight ${compact ? "text-3xl" : "text-4xl"}`}
                placeholder="0"
                style={{ width: "100%" }}
              />
            </div>
            <div className="w-28 h-[1.5px] bg-rose-400 mb-4" />

            

            {/* MP2 Row */}
            <div className={`flex items-center justify-between rounded-xl border px-4 py-3 transition-colors duration-200 max-w-xl mt-6 ${
  mp2Enabled ? "bg-emerald-50 border-emerald-100" : "bg-slate-50 border-slate-100"
}`}>
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-white rounded-lg border border-slate-100 flex items-center justify-center">
                  <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                  </svg>
                </div>
                <div>
                  <p className="text-[10px] font-black tracking-[0.15em] uppercase text-slate-700">Pag-IBIG MP2 Savings</p>
                  <p className="text-[9px] font-medium tracking-wider uppercase text-slate-400">
                    {mp2Enabled ? "Voluntary Contribution (min. ₱500)" : "Disabled — no contribution"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                {mp2Enabled && (
                  <div className="flex flex-col items-end">
                    <div className="flex items-center gap-1 bg-white/70 border border-slate-200 rounded-md px-2 py-1 shadow-sm">
                      <span className="text-slate-400 text-sm font-light">₱</span>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={mp2Draft}
                        onChange={handleMp2Change}
                        onBlur={handleMp2Blur}
                        className={`w-14 text-right text-[13px] font-black bg-transparent border-none outline-none tabular-nums transition-colors ${
                          // ✅ Show red hint while draft is below 500 to signal invalid state
                          parseInt(mp2Draft, 10) < 500 || isNaN(parseInt(mp2Draft, 10))
                            ? "text-rose-400"
                            : "text-emerald-700 focus:text-rose-600"
                        }`}
                      />
                    </div>
                    {/* ✅ Inline warning shown only while typing an invalid amount */}
                    {(isNaN(parseInt(mp2Draft, 10)) || parseInt(mp2Draft, 10) < 500) && (
                      <p className="text-[8px] text-rose-400 font-bold tracking-wide mt-0.5">min. ₱500</p>
                    )}
                  </div>
                )}

                <button
                  onClick={handleMp2Toggle}
                  className={`w-9 h-5 rounded-full relative flex items-center px-0.5 cursor-pointer transition-colors duration-200 ${
                    mp2Enabled ? "bg-emerald-500" : "bg-slate-200"
                  }`}
                >
                  <div className={`w-4 h-4 bg-white rounded-full shadow-sm transition-transform duration-200 ${
                    mp2Enabled ? "translate-x-4" : "translate-x-0"
                  }`} />
                </button>
              </div>
            </div>
          </div>

          {/* Right: stat cards + save button */}
          <div className="flex flex-col gap-3 min-w-[230px]">
            <div className="flex flex-row gap-5 mt-8">
              <StatCard label="Net Pay"          value={payroll.netPay}             color="text-emerald-500" />
              <StatCard label="Employee Deductions" value={payroll.employeeDeductions} color="text-rose-500" />
              <StatCard label="Employer Deductions"    value={payroll.employerDeductions}       color="text-blue-600" />
            </div>

            <div className="flex justify-end">
              <button
                onClick={() => setSaveModalOpen(true)}
                disabled={saving}
                className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-[9px] font-black tracking-[0.12em] uppercase px-4 py-2.5 rounded-lg transition-colors mt-6"
              >
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
                </svg>
                {saving ? "Saving..." : "Save Calculation"}
              </button>
            </div>
          </div>
        </div>

        <SaveCalculationModal
          isOpen={saveModalOpen}
          onClose={() => setSaveModalOpen(false)}
          onConfirm={async (name) => {
            await onSave?.(name);
          }}
          basicSalary={payroll.monthly_basic_salary}
          netTakeHome={payroll.netPay}
        />
      </div>
    );
  }

 function StatCard({ label, value, color }) {
  return (
    <div className="bg-slate-50 border border-slate-100 rounded-xl px-8 py-5 text-center">
      <p className="text-[8px] font-bold tracking-[0.18em] uppercase text-slate-400 mb-1">{label}</p>
      <p className={`text-[18px] font-black tabular-nums ${color}`}>{peso(value)}</p>
    </div>
  );
}

  // ─── Margin Section ───────────────────────────────────────────────────────────
  function MarginSection({ payroll, clientBudget, setClientBudget }) {
    const [budgetDraft, setBudgetDraft] = useState(clientBudget > 0 ? String(clientBudget) : "");
    const [marginDraft, setMarginDraft] = useState(clientBudget > 0 ? payroll.marginPct.toFixed(2) : "");
    const [lastEdited, setLastEdited] = useState("budget");

    useEffect(() => {
      if (lastEdited === "budget") {
        if (clientBudget > 0) setMarginDraft(payroll.marginPct.toFixed(2));
        else setMarginDraft("");
      }
    }, [payroll.marginPct, clientBudget]);

    const handleBudgetChange = (e) => {
      const raw = e.target.value.replace(/[^0-9]/g, "");
      setBudgetDraft(raw);
      setLastEdited("budget");
      const val = parseInt(raw, 10);
      if (!isNaN(val) && val > 0) {
        setClientBudget(val);
        setMarginDraft(((1 - payroll.companyMonthlySalary / val) * 100).toFixed(2));
      } else {
        setClientBudget(0);
        setMarginDraft("");
      }
    };

    const handleBudgetBlur = () => {
      const val = parseInt(budgetDraft, 10);
      if (isNaN(val) || val <= 0) { setBudgetDraft(""); setClientBudget(0); setMarginDraft(""); }
    };

    const handleMarginChange = (e) => {
    const raw = e.target.value.replace(/[^0-9.]/g, "");
    setMarginDraft(raw);
    setLastEdited("margin");
    const pct = parseFloat(raw);
    if (!isNaN(pct) && pct >= 0 && pct < 100) {
      const newBudget = Math.round(payroll.companyMonthlySalary / (1 - pct / 100));
      setClientBudget(newBudget);
      setBudgetDraft(String(newBudget));
    }
  }

    const handleMarginBlur = () => {
      const pct = parseFloat(marginDraft);
      if (isNaN(pct) || pct < 0 || pct >= 100) {
        setMarginDraft(clientBudget > 0 ? payroll.marginPct.toFixed(2) : "");
      }
    };

    
    const estAmount = payroll.marginPeso;


    return (
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden mb-5">
        
        <div className="grid grid-cols-12 px-7 py-3 border-t border-slate-100">
          <div className="col-span-5"><span className="text-[9px] font-black tracking-[0.2em] uppercase text-slate-400">Client Budget (₱)</span></div>
          <div className="col-span-4 text-center"><span className="text-[9px] font-black tracking-[0.2em] uppercase text-slate-400">Margin %</span></div>
          <div className="col-span-3 text-right"><span className="text-[9px] font-black tracking-[0.2em] uppercase text-slate-400">Margin Peso</span></div>
        </div>
        <div className="grid grid-cols-12 px-7 py-8 border-t border-slate-100 items-center">
          <div className="col-span-5">
            <div className="flex flex-col">
              <div className="flex items-baseline gap-1">
                <span className="text-slate-400 text-lg font-light">₱</span>
                <input type="text" inputMode="numeric" value={budgetDraft}
                  onChange={handleBudgetChange} onBlur={handleBudgetBlur}
                  placeholder="e.g. 75,000"
                  className="text-[18px] font-black text-slate-800 bg-transparent border-none outline-none w-36 tracking-tight focus:text-rose-600 transition-colors" />
              </div>
              <div className="h-[1.5px] bg-rose-400 mt-1.5 w-40" />
            </div>
          </div>
          <div className="col-span-4 flex items-center justify-center">
            <div className="flex flex-col items-center">
              <div className="flex items-baseline gap-1">
                <input type="text" inputMode="decimal" value={marginDraft}
                  onChange={handleMarginChange} onBlur={handleMarginBlur}
                  placeholder="0.00"
                  className="w-20 text-center text-[22px] font-black text-slate-800 bg-transparent border-none outline-none tabular-nums focus:text-rose-600 transition-colors" />
                <span className="text-[16px] font-bold text-slate-400">%</span>
              </div>
              <div className="h-[1.5px] bg-slate-200 mt-1.5 w-20" />
            </div>
          </div>
          <div className="col-span-3 text-right">
            <p className="text-[18px] font-black text-rose-500 tabular-nums leading-tight">{peso(estAmount)}</p>
            <p className="text-[9px] text-slate-400 font-bold mt-1.5 lowercase tracking-wide">
              {lastEdited === "margin" ? "% of client budget" : "based on client budget"}
            </p>
          </div>
        </div>
      </div>
    );
  }

  // ─── Row helpers ──────────────────────────────────────────────────────────────
  function EERow({ label, value, deduction, bold }) {
    return (
      <div className={`flex justify-between items-center py-3 border-b border-slate-100 last:border-0 ${bold ? "border-t-2 border-slate-200 mt-16 pt-4" : ""}`}>
        <span className={bold ? "text-[10px] font-black tracking-[0.15em] uppercase text-slate-800" : "text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500"}>{label}</span>
        <span className={bold ? "text-[16px] font-black tabular-nums text-emerald-500" : deduction ? "text-[13px] font-bold tabular-nums text-rose-500" : "text-[13px] font-bold tabular-nums text-slate-700"}>
          {deduction ? `(${peso(value)})` : peso(value)}
        </span>
      </div>
    );
  }

  function ERRow({ label, value, accent, bold }) {
    return (
      <div className={`flex justify-between items-center py-3 border-b border-slate-100 last:border-0 ${bold ? "border-t-2 border-slate-200 mt-2 pt-4" : ""}`}>
        <span className={bold ? "text-[10px] font-black tracking-[0.15em] uppercase text-slate-800" : "text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500"}>{label}</span>
        <span className={bold ? "text-[16px] font-black tabular-nums text-blue-700" : accent ? "text-[13px] font-bold tabular-nums text-blue-600" : "text-[13px] font-bold tabular-nums text-slate-700"}>
          {peso(value)}
        </span>
      </div>
    );
  }

  // ─── Main ─────────────────────────────────────────────────────────────────────
  export default function CalculatorTab({
    payroll, salary, setSalary,
    clientBudget, setClientBudget,
    mp2Enabled, setMp2Enabled,
    mp2Amount,  setMp2Amount,
    onSave, saving,
  }) {
    

    return (
      <div className="p-6">
        <SalaryInputSection
          salary={salary}             setSalary={setSalary}
          clientBudget={clientBudget} setClientBudget={setClientBudget}
          mp2Enabled={mp2Enabled}     setMp2Enabled={setMp2Enabled}
          mp2Amount={mp2Amount}       setMp2Amount={setMp2Amount}
          payroll={payroll}
          onSave={onSave}
          saving={saving}
        />
        <MarginSection
          payroll={payroll}
          clientBudget={clientBudget}
          setClientBudget={setClientBudget}
        />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
            <div className="flex items-center gap-2.5 mb-5">
              <div className="w-[3px] h-5 bg-emerald-500 rounded-full" />
              <span className="text-[11px] font-black tracking-[0.18em] uppercase text-slate-700">Employee Salary Computation</span>
            </div>
            <EERow label="Monthly Basic Salary"            value={payroll.monthly_basic_salary} />
            <EERow label="— SSS (Employee)"        value={payroll.sssEE}          deduction />
            <EERow label="— PhilHealth (Employee)" value={payroll.philhealthEE}   deduction />
            <EERow label="— Pag-IBIG (Employee)"   value={payroll.pagibigEE}      deduction />
            <EERow label="— Withholding Tax"        value={payroll.tax}            deduction />
            <EERow label="Net Pay (Take-Home)"      value={payroll.netPay}         bold  />
          </div>
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
            <div className="flex items-center gap-2.5 mb-5">
              <div className="w-[3px] h-5 bg-blue-600 rounded-full" />
              <span className="text-[11px] font-black tracking-[0.18em] uppercase text-slate-700">Client Budget Computation</span>
            </div>
            <ERRow label="Monthly Basic Salary"            value={payroll.monthly_basic_salary} />
            <ERRow label="+ SSS (Employer)"        value={payroll.sssER}             accent />
            <ERRow label="+ PhilHealth (Employer)" value={payroll.philhealthER}      accent />
            <ERRow label="+ Pag-IBIG (Employer)"   value={payroll.pagibigER}         accent />
            <ERRow label="Company Monthly Basic Salary"     value={payroll.companyMonthlySalary} bold />
            <ERRow label="+ Company Margin" value={payroll.marginPeso} accent />
            <ERRow label="Client Budget"     value={payroll.employerCost}      bold />
          </div>
        </div>
      </div>
    );
  }