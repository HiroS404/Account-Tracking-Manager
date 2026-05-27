import React from "react";
import { SalaryInputSection } from "./CalculatorTab";

const peso = (n) =>
  "₱" + new Intl.NumberFormat("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);

function ContribCard({ iconBg, icon, title, subtitle, rows, totalLabel, totalValue, totalColor }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 flex flex-col">
      <div className="flex items-center gap-3 mb-5">
        <div className={`w-9 h-9 ${iconBg} rounded-xl flex items-center justify-center flex-shrink-0`}>
          {icon}
        </div>
        <div>
          <p className="text-[11px] font-black tracking-[0.14em] uppercase text-slate-800 leading-tight">{title}</p>
          {subtitle && <p className="text-[9px] text-slate-400 tracking-wider uppercase mt-0.5">{subtitle}</p>}
        </div>
      </div>

      <div className="flex-1">
  {rows.map((row, i) => (
          <div key={i} className="flex justify-between items-center py-3 border-b border-slate-100 last:border-0">
            <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">{row.label}</span>
            <span className={`text-[13px] font-bold tabular-nums ${row.red ? "text-rose-500" : "text-slate-700"}`}>
              {row.red ? `(${peso(row.value)})` : peso(row.value)}
            </span>
          </div>
        ))}
      </div>

      <div className="mt-auto pt-4 border-t-2 border-slate-200 flex justify-between items-center">
  <span className="text-[10px] font-black tracking-[0.15em] uppercase text-slate-600">{totalLabel}</span>
        <span className={`text-[15px] font-black tabular-nums ${totalColor}`}>{peso(totalValue)}</span>
      </div>
    </div>
  );
}

export default function BreakdownTab({
  payroll,
  salary,       setSalary,
  clientBudget, setClientBudget,
  mp2Enabled,   setMp2Enabled,   // ✅ FIX 1: was missing, caused toggle to break
  mp2Amount,    setMp2Amount,
}) {
  return (
    <div className="p-6">
      {/* ✅ FIX 2: removed compact — now matches CalculatorTab's SalaryInputSection exactly */}
      <SalaryInputSection
        salary={salary}             setSalary={setSalary}
        clientBudget={clientBudget} setClientBudget={setClientBudget}
        mp2Enabled={mp2Enabled}     setMp2Enabled={setMp2Enabled}
        mp2Amount={mp2Amount}       setMp2Amount={setMp2Amount}
        payroll={payroll}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

        {/* SSS */}
        <ContribCard
          iconBg="bg-rose-50"
          icon={<svg className="w-5 h-5 text-rose-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>}
          title="SSS Contribution"
          subtitle="Social Security System · 2026 Rates"
          rows={[
            { label: "Employee Share",             value: payroll.sssEE },
            { label: "Employer Share (incl. EC)",  value: payroll.sssER },
            { label: "MSC",                        value: payroll.sss_totalMSC },
            { label: "MPF",                        value: payroll.sss_mpf },
          ]}
          totalLabel="Total SSS"
          totalValue={payroll.sssEE + payroll.sssER}
          totalColor="text-rose-500"
        />

        {/* Pag-IBIG */}
        <ContribCard
          iconBg="bg-emerald-50"
          icon={<svg className="w-5 h-5 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>}
          title="Pag-IBIG Contribution"
          subtitle="Home Development Mutual Fund · 2026"
          rows={[
            { label: `Employee Share (incl. MP2 ₱${payroll.mp2})`, value: payroll.pagibigEE },
            { label: "Employer Share",                               value: payroll.pagibigER },
          ]}
          totalLabel="Total Pag-IBIG"
          totalValue={payroll.pagibigEE + payroll.pagibigER}
          totalColor="text-emerald-500"
        />

        {/* PhilHealth */}
        <ContribCard
          iconBg="bg-blue-50"
          icon={<svg className="w-5 h-5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" /></svg>}
          title="PhilHealth Contribution"
          subtitle="Philippine Health Insurance · 5.5% (2026)"
          rows={[
            { label: "Employee Share (2.75%)", value: payroll.philhealthEE },
            { label: "Employer Share (2.75%)", value: payroll.philhealthER },
            { label: "Contribution Base",      value: payroll.philhealthBase },
          ]}
          totalLabel="Total PhilHealth"
          totalValue={payroll.philhealthEE + payroll.philhealthER}
          totalColor="text-blue-600"
        />

        {/* Withholding Tax */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 flex flex-col">
  <div className="flex items-center gap-3 mb-5">
            <div className="w-9 h-9 bg-amber-50 rounded-xl flex items-center justify-center flex-shrink-0">
              <svg className="w-5 h-5 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <p className="text-[11px] font-black tracking-[0.14em] uppercase text-slate-800 leading-tight">Withholding Tax</p>
              <p className="text-[9px] text-slate-400 tracking-wider uppercase mt-0.5">TRAIN Law Computation</p>
            </div>
          </div>

          <div className="flex justify-between items-center py-3 border-b border-slate-100">
            <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">Monthly Basic Salary</span>
            <span className="text-[13px] font-bold tabular-nums text-slate-700">{peso(payroll.monthly_basic_salary)}</span>
          </div>
          <div className="flex justify-between items-center py-3 border-b border-slate-100">
            <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">Prescribed Withholding Tax</span>
            <span className="text-[13px] font-bold tabular-nums text-rose-500">
              {peso(payroll.prescribedTax || 0)}
            </span>
          </div>
          <div className="flex justify-between items-center py-3 border-b border-slate-100">
            <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">Tax on Excess</span>
            <span className="text-[13px] font-bold tabular-nums text-rose-500">
              {peso(payroll.taxOnExcess || 0)}
            </span>
          </div>

          <div className="mt-auto pt-4 border-t-2 border-slate-200 flex justify-between items-center">
  <span className="text-[10px] font-black tracking-[0.15em] uppercase text-slate-600">Monthly Tax Due</span>
            <span className="text-[15px] font-black tabular-nums text-amber-500">{peso(payroll.tax)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
