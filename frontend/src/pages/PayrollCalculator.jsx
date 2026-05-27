import CalculatorTab from "../components/content/calculatorTab/CalculatorTab";
import BreakdownTab from "../components/content/calculatorTab/BreakdownTab";
import CalculationHistoryPopover from "../components/content/calculatorTab/popoverHistory/CalculationHistoryPopover";
import { useState, useMemo, useEffect } from "react";
import api from "../utils/apiHelper";

// ─── 2026 PH Payroll Engine ────────────────────────────────────────────────
export function computePayroll(monthly_basic_salary, client_budget, mp2 = 500) {
  const gross = Math.max(0, monthly_basic_salary);
 if (gross === 0) {
    return {
      monthly_basic_salary: 0, client_budget, mp2,
      philhealthEE: 0, philhealthER: 0, philhealthBase: 0,
      sss_totalMSC: 0, sss_mpf: 0, sss_ec: 0,
      sssEE_regular: 0, sssEE_mpf: 0, sssEE: 0,
      sssER_regular: 0, sssER_mpf: 0, sssER: 0,
      tax: 0, pagibigEE: 0, pagibigER: 0,
      employeeDeductions: 0, employerDeductions: 0,
      companyMonthlySalary: 0, netPay: 0,
      marginPeso: 0, marginPct: 0, employerCost: 0, prescribedTax: 0,
    };
  }
  const phBase = Math.min(Math.max(gross, 10_000), 50_000);
  const philhealthContribution = phBase * 0.055;
  const philhealthEE = philhealthContribution / 2;
  const philhealthER = philhealthContribution / 2;

  const rawMSC   = gross / 500;
  const totalMSC = Math.max(Math.round(rawMSC) * 500, 5_000);
  const mpf = totalMSC > 20_000 ? totalMSC - 20_000 : 0;
  const ec = totalMSC >= 15_000 ? 30 : 10;
  const sssEE_regular = (totalMSC - mpf) * 0.05;
  const sssEE_mpf     = mpf * 0.05;
  const sssEE         = sssEE_regular + sssEE_mpf;
  const sssER_regular = (totalMSC - mpf) * 0.10;
  const sssER_mpf     = mpf * 0.10;
  const sssER         = sssER_regular + sssER_mpf + ec;

//tax computation 
 const ti = gross;
let prescribedTax = 0;
let taxOnExcess   = 0;
let taxRate       = 0;
let taxMinimum    = 0;

if      (ti <= 20_832)  { prescribedTax = 0;          taxRate = 0;    taxMinimum = 0;        }
else if (ti <= 33_332)  { prescribedTax = 0;           taxRate = 0.15; taxMinimum = 20_833;   }
else if (ti <= 66_666)  { prescribedTax = 1_875;       taxRate = 0.20; taxMinimum = 33_333;   }
else if (ti <= 166_666) { prescribedTax = 8_541.80;    taxRate = 0.25; taxMinimum = 66_667;   }
else if (ti <= 666_666) { prescribedTax = 33_541.80;   taxRate = 0.30; taxMinimum = 166_667;  }
else                    { prescribedTax = 183_541.80;  taxRate = 0.35; taxMinimum = 666_667;  }

taxOnExcess = taxRate * (ti - taxMinimum);
const tax   = prescribedTax + taxOnExcess;


  const pagibigBase    = Math.min(gross, 10_000);
  const pagibigEE_rate = gross <= 1_500 ? 0.01 : 0.02;
  const pagibigEE      = (pagibigBase * pagibigEE_rate) + mp2;
  const pagibigER      = pagibigBase * 0.02;

  const employeeDeductions = philhealthEE + sssEE + tax + pagibigEE;
  const employerDeductions = philhealthER + sssER + pagibigER;
  const companyMonthlySalary  = gross + employerDeductions;
  const netPay             = gross - employeeDeductions;
  const marginPeso         = client_budget - companyMonthlySalary;
  const marginPct          = client_budget > 0
    ? (1 - (companyMonthlySalary / client_budget)) * 100
    : 0;
  const employerCost = gross + employerDeductions + marginPeso;
console.log("Gross:", gross , "month:" , companyMonthlySalary );
  const r = (n) => Math.round(n * 100) / 100;

  return {
    monthly_basic_salary: gross,
    client_budget,
    mp2,
    philhealthEE:       r(philhealthEE),
    philhealthER:       r(philhealthER),
    philhealthBase:     phBase,
    sss_totalMSC:       totalMSC,
    sss_mpf:            mpf,
    sss_ec:             ec,
    sssEE_regular:      r(sssEE_regular),
    sssEE_mpf:          r(sssEE_mpf),
    sssEE:              r(sssEE),
    sssER_regular:      r(sssER_regular),
    sssER_mpf:          r(sssER_mpf),
    sssER:              r(sssER),
    tax:                r(tax),
    pagibigEE:          r(pagibigEE),
    pagibigER:          r(pagibigER),
    employeeDeductions: r(employeeDeductions),
    employerDeductions: r(employerDeductions),
    companyMonthlySalary:  r(companyMonthlySalary),
    netPay:             r(netPay),
    marginPeso:         r(marginPeso), 
    marginPct:          r(marginPct),
    employerCost:       r(employerCost),
    prescribedTax: r(prescribedTax),
taxOnExcess:   r(taxOnExcess),
  };
}

// ─── App Shell ───────────────────────────────────────────────────────────────
const TABS = ["Calculator", "Breakdown"];

const BackIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
  </svg>
);

export default function PayrollCalculator() {
  const [salary,       setSalary]       = useState(0);
  const [clientBudget, setClientBudget] = useState(0);
  const [mp2Enabled,   setMp2Enabled]   = useState(false);
  const [mp2Amount,    setMp2Amount]    = useState(0);
  const [activeTab,    setActiveTab]    = useState("Calculator");
  const [savedHistory, setSavedHistory] = useState([]);
  const [saving, setSaving] = useState(false);

  const payroll = useMemo(
    () => computePayroll(salary, clientBudget, mp2Amount),
    [salary, clientBudget, mp2Amount]
  );

  useEffect(() => {
  const loadHistory = async () => {
    try {
      const userId = getUserId();
      if (!userId) return;

      const res = await api.get("/calculator-history", {
        params: { user_id: userId },
      });

      const entries = res.data.history || [];

      setSavedHistory(
        entries.map((entry) => {
          let inputs = {};
          try {
            inputs = JSON.parse(entry.inputs || "{}");
          } catch {}

          return {
            calc_id: entry.calc_id,
            name: entry.label || "Untitled",
            date: new Date(entry.created_date).toLocaleDateString("en-PH", {
              month: "short",
              day: "numeric",
              year: "numeric",
            }),
            netPay: inputs.netPay || 0,
            basicSalary: inputs.basicSalary || 0,
            clientBudget: inputs.clientBudget || 0,
            employerCost: inputs.employerCost || 0,
            marginPeso: inputs.marginPeso || 0,
            marginPct: inputs.marginPct || 0,
            mp2Enabled: inputs.mp2Enabled ?? false,
            mp2Amount: inputs.mp2Amount ?? 0, 
            employeeDeductions: inputs.employeeDeductions || 0,
employerDeductions: inputs.employerDeductions || 0
          };
        })
      );
    } catch (err) {
      console.error("Failed to load history:", err);
    }
  };

  loadHistory();
}, []);

  // ✅ Save now captures ALL fields the popover displays
 const handleSave = async (name) => {
  const userId = getUserId();
  if (!userId) return;

  setSaving(true);

  try {
    const payload = {
      user_id: userId,
      label: name,
      inputs: {
        salary: payroll.monthly_basic_salary,
        clientBudget: payroll.client_budget,
        mp2Enabled,
        mp2Amount, // ✅ new field
        netPay: payroll.netPay,
        basicSalary: payroll.monthly_basic_salary,
        employerCost: payroll.employerCost,
        marginPeso: payroll.marginPeso,
        marginPct: payroll.marginPct,
         employeeDeductions: payroll.employeeDeductions,  
  employerDeductions: payroll.employerDeductions,
      },
      result: payroll.employerCost,
    };

    const res = await api.post("/calculator-history", payload);
    const entry = res.data;

    setSavedHistory((prev) => [
      {
        calc_id: entry.calc_id,
        name: entry.label || name,
        date: new Date(entry.created_date).toLocaleDateString("en-PH", {
          month: "short",
          day: "numeric",
          year: "numeric",
        }),
        netPay: payroll.netPay,
        basicSalary: payroll.monthly_basic_salary,
        clientBudget: payroll.client_budget,
        employerCost: payroll.employerCost,
        marginPeso: payroll.marginPeso,
        marginPct: payroll.marginPct,
        mp2Enabled,
        mp2Amount, 
        employeeDeductions: payroll.employeeDeductions,  
    employerDeductions: payroll.employerDeductions,  
      },
      ...prev,
    ]);
  } catch (err) {
    console.error("Save failed:", err);
  } finally {
    setSaving(false);
  }
};

  // ✅ Delete by calc_id — wired to the popover's onDelete prop
  const handleDelete = async (calc_id) => {
  try {
    await api.delete(`/calculator-history/${calc_id}`);
    setSavedHistory((prev) =>
      prev.filter((item) => item.calc_id !== calc_id)
    );
  } catch (err) {
    console.error("Delete failed:", err);
  }
};
  function getUserId() {
  try {
    const userData = JSON.parse(localStorage.getItem("atm_user"));
    return userData?.user_id || null;
  } catch {
    return null;
  }
}

  return (
    <div className="w-full py-6 px-8">
    <div className="w-full max-w-7xl mx-auto">

        {/* ── Header ───────────────────────────────────────────────────── */}
        <header className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3 ml-6">
            <div className="w-[3px] h-10 bg-rose-600 rounded-full"  />
            <div>
              <h1 className="text-4xl md:text-4xl font-extrabold text-navy uppercase tracking-tight ">
                Margin Calculator
              </h1>
              <p className="text-gray-400 font-medium mt-2 uppercase text-xs tracking-widest">
                 Margin Analysis and Profitability Metrics per Candidate
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 mr-6">
           
            <CalculationHistoryPopover
              history={savedHistory}
              onDelete={handleDelete}
            />

            <div className="flex bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
              {TABS.map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-4 py-2 text-[11px] font-bold tracking-wide transition-all duration-150 ${
                    activeTab === tab
                      ? "bg-rose-600 text-white"
                      : "text-slate-500 hover:text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            <button onClick={() => (window.location.href = "/accounts")} className="w-8 h-8 bg-white border border-slate-200 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-600 transition-colors shadow-sm">
              <BackIcon />
            </button>
          </div>
        </header>

        {/* ── Tab Content ──────────────────────────────────────────────── */}
        {activeTab === "Calculator" && (
          <CalculatorTab
            payroll={payroll}
            salary={salary}             setSalary={setSalary}
            clientBudget={clientBudget} setClientBudget={setClientBudget}
            mp2Enabled={mp2Enabled}     setMp2Enabled={setMp2Enabled}
            mp2Amount={mp2Amount}       setMp2Amount={setMp2Amount}
            onSave={handleSave}
  saving={saving}
          />
        )}
        {activeTab === "Breakdown" && (
          <BreakdownTab
            payroll={payroll}
            salary={salary}             setSalary={setSalary}
            clientBudget={clientBudget} setClientBudget={setClientBudget}
            mp2Enabled={mp2Enabled}     setMp2Enabled={setMp2Enabled}
            mp2Amount={mp2Amount}       setMp2Amount={setMp2Amount}
          />
        )}
      </div>
    </div>
  );
}
