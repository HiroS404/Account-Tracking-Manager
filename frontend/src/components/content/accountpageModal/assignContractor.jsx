import React, { useState, useEffect, useRef, useCallback } from 'react';
import api from '../../../utils/apiHelper';

/* ── Field error ── */
const FieldError = ({ msg }) =>
  msg ? (
    <p className="mt-1.5 flex items-start gap-1 text-[11px] font-bold text-red-500 uppercase tracking-wide">
      <svg className="flex-shrink-0 mt-[1px]" width="11" height="11" viewBox="0 0 12 12" fill="none">
        <circle cx="6" cy="6" r="5" stroke="currentColor" strokeWidth="1.5"/>
        <path d="M6 3.5v3M6 8.5v.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      </svg>
      {msg}
    </p>
  ) : null;

/* ── Validation ── */
function validate(form) {
  const errors = {};
  if (!form.talentName.trim())  errors.talentName = 'Talent name is required.';
  if (form.billRate <= 0)       errors.billRate   = 'Bill rate must be greater than 0.';
  if (form.buyRate  <= 0)       errors.buyRate    = 'Buy rate must be greater than 0.';
  /* FIX 2 — Deminimis is now required (must be > 0) */
  if (form.deminimis <= 0)      errors.deminimis  = 'De minimis must be greater than 0.';
  if (form.duration <= 0)       errors.duration   = 'Duration must be greater than 0.';
  if (!form.startDate)          errors.startDate  = 'Start date is required.';
  if (form.endDate && form.startDate && form.endDate < form.startDate)
    errors.endDate = 'End date must be on or after start date.';
  return errors;
}

/* ── TalentCombobox ── */
function TalentCombobox({ value, onChange, talents, hasError }) {
  const [open, setOpen]   = useState(false);
  const containerRef      = useRef(null);
  const listRef           = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', handler);
    return () => document.removeEventListener('pointerdown', handler);
  }, []);

  const select = useCallback((t) => {
    const name = t.name ?? t.talent_name ?? '';
    onChange({ id: t.id ?? t.talent_id ?? '', name });
    setOpen(false);
  }, [onChange]);

  return (
    <div ref={containerRef} className="relative">
      {/* FIX 3 — Added pr-10 so the chevron icon has breathing room from the edge */}
      <div className={`flex items-center h-11 rounded-xl border px-4 pr-10 gap-2 transition-all cursor-pointer ${
        open        ? 'border-teal-300 ring-2 ring-teal-100 bg-[#F0F4FA]'
        : hasError  ? 'border-red-400 bg-red-50/30'
                    : 'border-slate-100 bg-[#F0F4FA] hover:border-slate-200'
      }`}
        onPointerDown={(e) => { e.preventDefault(); setOpen((o) => !o); }}>
        <span className={`flex-1 min-w-0 text-base font-semibold select-none truncate ${value ? 'text-navy' : 'text-[#B8C4DA]'}`}>
          {value || 'Select idle talent…'}
        </span>
        {value && (
          <button type="button" tabIndex={-1}
            onPointerDown={(e) => { e.stopPropagation(); e.preventDefault(); onChange({ id: '', name: '' }); }}
            className="text-[#B8C4DA] hover:text-slate-400 transition-colors flex-shrink-0">
            <svg width="13" height="13" viewBox="0 0 14 14" fill="none"><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>
          </button>
        )}
        {/* FIX 3 — Chevron moved to absolute position with right spacing so it's consistently inset */}
        <span
          className="absolute right-3 top-1/2 -translate-y-1/2 text-[#B8C4DA] flex-shrink-0 pointer-events-none"
          style={{ transform: `translateY(-50%) rotate(${open ? 180 : 0}deg)`, transition: 'transform 0.15s' }}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </span>
      </div>

      {open && (
        <ul ref={listRef} role="listbox"
          className="absolute z-20 mt-1.5 w-full bg-white border border-slate-100 rounded-xl shadow-2xl overflow-auto"
          style={{ maxHeight: '12rem' }}>
          {talents.length === 0 ? (
            <li className="px-4 py-3 text-sm text-[#91A5C6] font-semibold select-none">No idle talents available.</li>
          ) : talents.map((t) => {
            const id = t.id ?? t.talent_id ?? ''; const name = t.name ?? t.talent_name ?? '';
            const isSelected = value === name;
            return (
              <li key={id || name} role="option" aria-selected={isSelected}
                onPointerDown={(e) => { e.preventDefault(); select(t); }}
                className={`flex items-center gap-2.5 px-4 py-2.5 text-sm font-semibold cursor-pointer select-none transition-colors
                  ${isSelected ? 'bg-teal-50/60 text-teal-600' : 'text-navy hover:bg-slate-50'}`}>
                <span className={`flex-shrink-0 w-3.5 ${isSelected ? 'text-teal-500' : 'text-transparent'}`}>
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M2 7l4 4 6-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
                </span>
                {name}
              </li>
            );
          })}

        </ul>
      )}
    </div>
  );
}

/* ── NumericInput ── */
function NumericInput({ value, onChange, prefix, step = '1', min = '0', hasError = false }) {
  const [raw, setRaw]         = useState(String(value ?? 0));
  const [focused, setFocused] = useState(false);

  useEffect(() => { if (!focused) setRaw(String(value ?? 0)); }, [value, focused]);

  const handleFocus  = (e) => { setFocused(true); e.target.select(); };
  const handleChange = (e) => {
    const val = e.target.value; setRaw(val);
    const parsed = step === '1' ? parseInt(val, 10) : parseFloat(val);
    onChange(isNaN(parsed) ? 0 : parsed);
  };
  const handleBlur = () => {
    setFocused(false);
    const parsed = step === '1' ? parseInt(raw, 10) : parseFloat(raw);
    const final  = isNaN(parsed) ? 0 : parsed;
    setRaw(String(final)); onChange(final);
  };

  const borderCls = hasError
    ? 'border-red-400 bg-red-50/30 focus:ring-red-200'
    : 'border-slate-100 bg-[#F0F4FA] focus:ring-teal-200';

  const base = `w-full h-11 rounded-xl border text-base font-semibold text-navy focus:outline-none focus:ring-2 transition-all ${borderCls}`;

  if (prefix) {
    return (
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-navy/50 font-extrabold text-sm select-none pointer-events-none">{prefix}</span>
        <input type="number" min={min} step={step} value={focused ? raw : value}
          onFocus={handleFocus} onChange={handleChange} onBlur={handleBlur}
          className={`${base} pl-8 pr-4`} />
      </div>
    );
  }
  return (
    <input type="number" min={min} step={step} value={focused ? raw : value}
      onFocus={handleFocus} onChange={handleChange} onBlur={handleBlur}
      className={`${base} px-4`} />
  );
}

/* ─────────────────────────────────────────────────────────────
   AssignContractorDrawer
───────────────────────────────────────────────────────────── */
const today = new Date().toISOString().split('T')[0];
const EMPTY_FORM = {
  talentId:   '',
  talentName: '',
  billRate:   0,
  buyRate:    0,
  deminimis:  0,
  duration:   0,
  startDate:  today,
  endDate:    '',
};

export default function AssignContractorDrawer({ show, requisition, onAssign, onCancel, onClose }) {
  const [form, setForm]       = useState(EMPTY_FORM);
  const [talents, setTalents] = useState([]);
  const [touched, setTouched] = useState({});

  useEffect(() => { if (show) { setForm({ ...EMPTY_FORM }); setTouched({}); } }, [show, requisition]);

  useEffect(() => {
    if (!show || !requisition?.role_id) return;
    api.get('/talents', { params: { role_id: requisition.role_id } })
      .then((res) => {
        const all = res.data?.talents || [];
        setTalents(all.filter((t) => {
          const st = (t.status || '').toLowerCase();
          if (st !== 'not_deployed') return false;
          return true;
        }));
      })
      .catch((err) => console.error('AssignContractorDrawer:', err));
  }, [show, requisition?.role_id]);

  if (!show || !requisition) return null;

  const set      = (key, val) => setForm((p) => ({ ...p, [key]: val }));
  const touch    = (field) => setTouched((t) => ({ ...t, [field]: true }));
  const touchAll = () => setTouched({ talentName: true, billRate: true, buyRate: true, deminimis: true, duration: true, startDate: true, endDate: true });

  const errors  = validate(form);
  const isValid = Object.keys(errors).length === 0;

  const handleSubmit = () => {
    touchAll();
    const errs = validate(form);
    if (Object.keys(errs).length > 0) {
      const first = Object.values(errs)[0];
      window.alert(first || 'Please fill all required fields.');
      return;
    }
    onAssign({ ...form });
  };

  const dateCls = (field) =>
    `w-full h-11 rounded-xl border px-4 text-base font-semibold text-navy focus:outline-none focus:ring-2 transition-all ${
      touched[field] && errors[field]
        ? 'border-red-400 bg-red-50/30 focus:ring-red-200'
        : 'border-slate-100 bg-[#F0F4FA] focus:ring-teal-200'
    }`;

  return (
    <>
      <div className="fixed inset-0 bg-black/30 backdrop-blur-[1px] z-[150]" onClick={onCancel} />
      <aside className="fixed top-0 right-0 h-full w-full max-w-[640px] bg-white shadow-2xl z-[160] border-l border-navy/10 flex flex-col">

        {/* Header */}
        <div className="bg-gradient-to-r from-[#13123F] to-[#0D1046] text-white px-6 py-5 flex items-start justify-between flex-shrink-0">
          <div className="flex items-center gap-3">
            <button type="button" onClick={onCancel}
              className="w-9 h-9 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center hover:bg-white/20 transition-colors" aria-label="Back">←</button>
          
            <div>
              <h2 className="text-3xl font-extrabold uppercase tracking-wide">Assign Consultant</h2>
              <p className="mt-1 text-[12px] uppercase tracking-[0.2em] text-white/70 font-semibold">Workflow Management Module</p>
            </div>
          </div>
          <button type="button" onClick={onCancel} className="text-white/60 hover:text-white text-3xl leading-none" aria-label="Close">×</button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          <div className="flex items-center gap-2 mb-2">
            <h4 className="text-sm font-extrabold uppercase tracking-[0.2em] text-navy">Assign New Consultant</h4>
          </div>
          <div className="border-b border-slate-100 mb-6" />

          <div className="space-y-5">

            {/* Talent Name */}
            <div>
              <label className="block mb-2 text-[12px] font-extrabold uppercase tracking-[0.15em] text-gray-500">Talent Name *</label>
              <TalentCombobox
                value={form.talentName} talents={talents}
                hasError={!!(touched.talentName && errors.talentName)}
                onChange={({ id, name }) => { setForm((p) => ({ ...p, talentId: id, talentName: name })); touch('talentName'); }}
              />
              <FieldError msg={touched.talentName && errors.talentName} />
            </div>

            {/* Bill Rate · Buy Rate · De minimis */}
            {/* Use subgrid rows: label / input / error — inputs stay aligned, errors expand naturally */}
            <div className="grid grid-cols-3 gap-x-4" style={{ alignItems: 'start' }}>
              {[['billRate','Bill Rate (PHP/mo)'],['buyRate','Buy Rate (PHP/mo)'],['deminimis','De minimis (PHP/mo)']].map(([field, label]) => (
                <div key={field} className="grid" style={{ gridTemplateRows: 'auto 44px auto' }}>
                  <label className="mb-2 text-[12px] font-extrabold uppercase tracking-[0.15em] text-gray-500">{label} *</label>
                  <NumericInput value={form[field]} prefix="₱" step="0.01" min="0"
                    hasError={!!(touched[field] && errors[field])}
                    onChange={(v) => { set(field, v); touch(field); }} />
                  <FieldError msg={touched[field] && errors[field]} />
                </div>
              ))}
            </div>

            {/* Duration · Start Date · End Date */}
            {/* Same subgrid-row treatment: label / input / error */}
            <div className="grid grid-cols-3 gap-x-4" style={{ alignItems: 'start' }}>
              <div className="grid" style={{ gridTemplateRows: 'auto 44px auto' }}>
                <label className="mb-2 text-[12px] font-extrabold uppercase tracking-[0.15em] text-gray-500">Duration (Months) *</label>
                <NumericInput value={form.duration} step="1" min="0"
                  hasError={!!(touched.duration && errors.duration)}
                  onChange={(v) => { set('duration', v); touch('duration'); }} />
                <FieldError msg={touched.duration && errors.duration} />
              </div>
              <div className="grid" style={{ gridTemplateRows: 'auto 44px auto' }}>
                <label className="mb-2 text-[12px] font-extrabold uppercase tracking-[0.15em] text-gray-500">Start Date *</label>
                <input type="date" value={form.startDate}
                  onChange={(e) => { set('startDate', e.target.value); touch('startDate'); }}
                  onBlur={() => touch('startDate')}
                  className={dateCls('startDate')} />
                <FieldError msg={touched.startDate && errors.startDate} />
              </div>
              <div className="grid" style={{ gridTemplateRows: 'auto 44px auto' }}>
                <label className="mb-2 text-[12px] font-extrabold uppercase tracking-[0.15em] text-gray-500">End Date</label>
                <input type="date" value={form.endDate}
                  onChange={(e) => { set('endDate', e.target.value); touch('endDate'); }}
                  onBlur={() => touch('endDate')}
                  className={dateCls('endDate')} />
                <FieldError msg={touched.endDate && errors.endDate} />
              </div>
            </div>

            {/* Status */}
            <div className="md:col-span-1">
              <label className="block mb-2 text-[12px] font-extrabold uppercase tracking-[0.15em] text-gray-500">Status *</label>
              <select value={form.status} onChange={(e) => { set('status', e.target.value); touch('status'); }}
                className={`w-full h-11 rounded-xl border pl-3 pr-4 text-base font-semibold text-navy focus:outline-none focus:ring-2 transition-all ${
                  touched.status && errors.status ? 'border-red-400 bg-red-50/30 focus:ring-red-200' : 'border-slate-100 bg-[#F0F4FA] focus:ring-teal-200'
                }`}>
                <option value="active">Active</option>
                <option value="terminated">Terminated</option>
              </select>
              <FieldError msg={touched.status && errors.status} />
            </div>

          </div>

          {/* Footer */}
          <div className="mt-10 flex items-center justify-end gap-3">
            <button type="button" onClick={onCancel}
              className="h-11 px-8 rounded-xl bg-[#F0F4FA] text-[#95A7C5] text-sm font-extrabold uppercase tracking-[0.12em] hover:bg-slate-200 transition-colors">
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              title={!isValid ? 'Fill talent, all rates > 0, de minimis, duration, and start date' : undefined}
              className={`h-11 px-8 rounded-xl text-white text-sm font-extrabold uppercase tracking-[0.12em] transition-colors ${
                isValid ? 'bg-teal-600 hover:bg-teal-700 cursor-pointer' : 'bg-teal-200 cursor-not-allowed opacity-90'
              }`}>
              Assign Consultant
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
