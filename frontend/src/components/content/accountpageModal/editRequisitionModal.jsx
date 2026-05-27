import React, { useState, useEffect } from 'react';
import { RoleCombobox } from './addRequisitionDrawer';

/* ── Field error ── */
const FieldError = ({ msg }) =>
  msg ? (
    <p className="mt-1.5 flex items-center gap-1 text-[11px] font-bold text-red-500 uppercase tracking-wide">
      <svg width="11" height="11" viewBox="0 0 12 12" fill="none">
        <circle cx="6" cy="6" r="5" stroke="currentColor" strokeWidth="1.5" />
        <path d="M6 3.5v3M6 8.5v.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
      {msg}
    </p>
  ) : null;

const inputCls = (hasError) =>
  `w-full h-11 rounded-xl border px-4 text-base font-semibold text-navy bg-[#F0F4FA] placeholder:text-[#B8C4DA] focus:outline-none focus:ring-2 transition-all ${
    hasError ? 'border-red-400 focus:ring-red-200 bg-red-50/30' : 'border-slate-100 focus:ring-navy/20'
  }`;

/* ── Validation ── */
function validate(form) {
  const errors = {};
  if (!form.role.trim())  errors.role     = 'Role is required.';
  if (form.quantity < 1)  errors.quantity  = 'Quantity must be at least 1.';
  if (!form.openDate)     errors.openDate  = 'Open date is required.';
  if (form.fillDate && form.openDate && form.fillDate < form.openDate)
    errors.fillDate = 'Fill date must be on or after open date.';
  if (form.qualifiedCandidates < 0)
    errors.qualifiedCandidates = 'Cannot be negative.';
  return errors;
}

/* ── NumericInput ── */
function NumericInput({ value, onChange, min = 0, step = 1, hasError = false }) {
  const [raw, setRaw]         = useState(String(value ?? 0));
  const [focused, setFocused] = useState(false);

  useEffect(() => { if (!focused) setRaw(String(value ?? 0)); }, [value, focused]);

  const handleFocus  = (e) => { setFocused(true); e.target.select(); };
  const handleChange = (e) => {
    const val = e.target.value; setRaw(val);
    const parsed = step < 1 ? parseFloat(val) : parseInt(val, 10);
    onChange(isNaN(parsed) ? min : Math.max(min, parsed));
  };
  const handleBlur = () => {
    setFocused(false);
    const parsed = step < 1 ? parseFloat(raw) : parseInt(raw, 10);
    const final  = isNaN(parsed) ? min : Math.max(min, parsed);
    setRaw(String(final)); onChange(final);
  };

  return (
    <input type="number" min={min} step={step} value={focused ? raw : value}
      onFocus={handleFocus} onChange={handleChange} onBlur={handleBlur}
      className={inputCls(hasError)} />
  );
}

/* ── Briefcase icon ── */
function BriefcaseIcon() {
}

export default function EditRequisitionModal({ isOpen, editingRequisition, onSave, onCancel, onBack, onDelete }) {
  const [form, setForm]       = useState({ role: '', role_id: null, seniority: null, quantity: 1, openDate: '', fillDate: '', status: 'ongoing', qualifiedCandidates: 0 });
  const [touched, setTouched] = useState({});

  useEffect(() => {
    if (editingRequisition) {
      setForm({
        role:                editingRequisition.role || '',
        role_id:             editingRequisition.role_id ?? null,
        seniority:           editingRequisition.seniority ?? null,
        quantity:            editingRequisition.quantity ?? 1,
        openDate:            editingRequisition.openDate || '',
        fillDate:            editingRequisition.fillDate || '',
        status:              editingRequisition.status || 'ongoing',
        qualifiedCandidates: editingRequisition.qualifiedCandidates ?? 0,
      });
      setTouched({});
    }
  }, [editingRequisition]);

  if (!isOpen || !editingRequisition) return null;

  const set      = (key, val) => setForm((p) => ({ ...p, [key]: val }));
  const touch    = (field) => setTouched((t) => ({ ...t, [field]: true }));
  const touchAll = () => setTouched({ role: true, quantity: true, openDate: true, fillDate: true, qualifiedCandidates: true });

  const errors  = validate(form);
  const isValid = Object.keys(errors).length === 0;

  const handleSubmit = () => {
    touchAll();
    if (!isValid) return;
    onSave({ ...form });
  };

  return (
    <>
      <div className="fixed inset-0 bg-black/30 backdrop-blur-[1px] z-[140]" onClick={onCancel} />
      <aside className="fixed top-0 right-0 h-full w-full max-w-[640px] bg-white shadow-2xl z-[150] border-l border-navy/10 flex flex-col">

        {/* Header */}
        <div className="bg-gradient-to-r from-[#13123F] to-[#0D1046] text-white px-6 py-5 flex items-start justify-between flex-shrink-0">
          <div className="flex items-center gap-3">
            <button type="button" onClick={onBack ?? onCancel}
              className="w-9 h-9 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center hover:bg-white/20 transition-colors" aria-label="Back">←</button>
            <div>
              <h2 className="text-3xl font-extrabold uppercase tracking-wide">Edit Requisition</h2>
              <p className="mt-1 text-[12px] uppercase tracking-[0.2em] text-white/70 font-semibold">Workflow Management Module</p>
            </div>
          </div>
          <button onClick={onCancel} className="text-white/60 hover:text-white text-3xl leading-none" aria-label="Close">×</button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          <div className="flex items-center gap-2 mb-2">

            <h4 className="text-sm font-extrabold uppercase tracking-[0.2em] text-navy">Edit Requisition</h4>
          </div>
          <div className="border-b border-slate-100 mb-6" />

          <div className="space-y-5">

            {/* Role — read-only display, not editable */}
            <div>
              <label className="block mb-2 text-[12px] font-extrabold uppercase tracking-[0.15em] text-gray-500">Role</label>
              <div className="w-full h-11 rounded-xl border border-slate-100 bg-slate-50 px-4 flex items-center gap-2 cursor-not-allowed select-none">
                <span className="flex-1 text-base font-semibold text-navy/40 truncate">{form.role}</span>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#B8C4DA" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0110 0v4" />
                </svg>
              </div>
            </div>

            {/* Quantity */}
            <div>
              <label className="block mb-2 text-[12px] font-extrabold uppercase tracking-[0.15em] text-gray-500">Quantity *</label>
              <NumericInput value={form.quantity} min={1} step={1}
                hasError={!!(touched.quantity && errors.quantity)}
                onChange={(v) => { set('quantity', v); touch('quantity'); }} />
              <FieldError msg={touched.quantity && errors.quantity} />
            </div>

            {/* Open Date + Fill Date */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block mb-2 text-[12px] font-extrabold uppercase tracking-[0.15em] text-gray-500">Open Date *</label>
                <input type="date" value={form.openDate}
                  onChange={(e) => { set('openDate', e.target.value); touch('openDate'); }}
                  onBlur={() => touch('openDate')}
                  className={inputCls(!!(touched.openDate && errors.openDate))} />
                <FieldError msg={touched.openDate && errors.openDate} />
              </div>
              <div>
                <label className="block mb-2 text-[12px] font-extrabold uppercase tracking-[0.15em] text-gray-500">Fill Date</label>
                <input type="date" value={form.fillDate}
                  onChange={(e) => { set('fillDate', e.target.value); touch('fillDate'); }}
                  onBlur={() => touch('fillDate')}
                  className={inputCls(!!(touched.fillDate && errors.fillDate))} />
                <FieldError msg={touched.fillDate && errors.fillDate} />
              </div>
            </div>

            {/* Status + Qualified Candidates */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block mb-2 text-[12px] font-extrabold uppercase tracking-[0.15em] text-gray-500">Status</label>
                <div className="relative">
                  <select value={form.status} onChange={(e) => set('status', e.target.value)}
                    className="w-full h-11 rounded-xl border border-slate-100 bg-[#F0F4FA] px-4 pr-10 text-base font-semibold text-navy appearance-none focus:outline-none focus:ring-2 focus:ring-navy/20">
                    <option value="ongoing">Ongoing</option>
                    <option value="filled">Filled</option>
                    <option value="not_filled">Not Filled</option>
                  </select>
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[#B8C4DA] pointer-events-none">
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  </span>
                </div>
              </div>
              <div>
                <label className="block mb-2 text-[12px] font-extrabold uppercase tracking-[0.15em] text-gray-500">Qualified Candidates</label>
                <NumericInput value={form.qualifiedCandidates} min={0} step={1}
                  hasError={!!(touched.qualifiedCandidates && errors.qualifiedCandidates)}
                  onChange={(v) => { set('qualifiedCandidates', v); touch('qualifiedCandidates'); }} />
                <FieldError msg={touched.qualifiedCandidates && errors.qualifiedCandidates} />
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="mt-10 flex items-center justify-end gap-3">
            <div className="flex items-center gap-3">
              <button type="button" onClick={onCancel}
                className="h-11 px-8 rounded-xl bg-[#F0F4FA] text-[#95A7C5] text-sm font-extrabold uppercase tracking-[0.12em] hover:bg-slate-200 transition-colors">
                Cancel
              </button>
              <button type="button" onClick={handleSubmit}
                className={`h-11 px-8 rounded-xl text-white text-sm font-extrabold uppercase tracking-[0.12em] transition-colors ${
                  isValid ? 'bg-red-600 hover:bg-red-700 cursor-pointer' : 'bg-[#F2A4AC] cursor-not-allowed'
                }`}>
                Update Requisition
              </button>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
