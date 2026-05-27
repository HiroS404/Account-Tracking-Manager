import React, { useState, useEffect, useRef, useCallback } from 'react';
import api from '../../../utils/apiHelper';

/* ── Field error message ── */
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

/* ── Border class helper ── */
const inputCls = (hasError, extra = '') =>
  `w-full h-11 rounded-xl border px-4 text-base font-semibold text-navy bg-[#FBFDFF] placeholder:text-[#B8C4DA] focus:outline-none focus:ring-2 transition-all ${
    hasError ? 'border-red-400 focus:ring-red-200 bg-red-50/30' : 'border-slate-100 focus:ring-navy/20'
  } ${extra}`;

/* ── Validation ── */
function validate(form) {
  const errors = {};
  if (!form.role.trim())   errors.role = 'Role is required.';
  if (!form.roleId)        errors.role = 'Please select a role from the list.';
  if (form.quantity < 1)   errors.quantity = 'Quantity must be at least 1.';
  if (!form.openDate)      errors.openDate = 'Open date is required.';
  if (form.fillDate && form.openDate && form.fillDate < form.openDate)
    errors.fillDate = 'Fill date must be on or after open date.';
  if (form.qualifiedCandidates < 0)
    errors.qualifiedCandidates = 'Cannot be negative.';
  return errors;
}

/* ─────────────────────────────────────────────
   NumericInput — clears leading zero on focus
────────────────────────────────────────────── */
function NumericInput({ value, onChange, min = 0, step = 1, hasError = false }) {
  const [raw, setRaw]         = useState(String(value ?? 0));
  const [focused, setFocused] = useState(false);

  useEffect(() => { if (!focused) setRaw(String(value ?? 0)); }, [value, focused]);

  const handleFocus = (e) => { setFocused(true); e.target.select(); };
  const handleChange = (e) => {
    const val = e.target.value;
    setRaw(val);
    const parsed = step < 1 ? parseFloat(val) : parseInt(val, 10);
    onChange(isNaN(parsed) ? min : Math.max(min, parsed));
  };
  const handleBlur = () => {
    setFocused(false);
    const parsed = step < 1 ? parseFloat(raw) : parseInt(raw, 10);
    const final  = isNaN(parsed) ? min : Math.max(min, parsed);
    setRaw(String(final));
    onChange(final);
  };

  return (
    <input
      type="number" min={min} step={step}
      value={focused ? raw : value}
      onFocus={handleFocus} onChange={handleChange} onBlur={handleBlur}
      className={inputCls(hasError)}
    />
  );
}

/* ─────────────────────────────────────────────
   RoleCombobox — autocomplete with API roles
────────────────────────────────────────────── */
export function RoleCombobox({ value, roleId: initialRoleId, onChange, hasError }) {
  const [allRoles, setAllRoles]         = useState([]);
  const [open, setOpen]                 = useState(false);
  const [selectedRoleId, setSelectedRoleId] = useState(initialRoleId ?? null);
  const containerRef                    = useRef(null);
  const listRef                         = useRef(null);

  useEffect(() => { setSelectedRoleId(initialRoleId ?? null); }, [initialRoleId]);

  useEffect(() => {
    let cancelled = false;
    api.get('/roles').then((res) => {
      const data = res.data.roles || [];
      if (!cancelled) setAllRoles(data);
    }).catch((err) => console.error('RoleCombobox:', err));
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    const onPointerDown = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, []);

  const select = useCallback((role) => {
    setSelectedRoleId(role.role_id);
    onChange(role.role_name, role.role_id, role.seniority ?? null);
    setOpen(false);
  }, [onChange]);

  const selectedRole = allRoles.find((r) => r.role_id === selectedRoleId) ?? null;

  return (
    <div ref={containerRef} className="relative">
      <div className={`flex items-center h-11 rounded-xl border gap-2 px-4 transition-all cursor-pointer ${
        open ? 'border-red-300 ring-2 ring-red-100'
        : hasError ? 'border-red-400 bg-red-50/30'
        : 'border-slate-100 bg-[#FBFDFF] hover:border-slate-200'
      }`}
        onPointerDown={(e) => { e.preventDefault(); setOpen((o) => !o); }}>
        <span className={`flex-1 min-w-0 text-base font-semibold select-none truncate ${value ? 'text-navy' : 'text-[#B8C4DA]'}`}>
          {value || 'Select a role…'}
        </span>
        {selectedRole?.seniority && (
          <span className="flex-shrink-0 text-[10px] font-extrabold uppercase tracking-wide text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
            {selectedRole.seniority}
          </span>
        )}
        {value && (
          <button type="button" tabIndex={-1}
            onPointerDown={(e) => { e.stopPropagation(); e.preventDefault(); setSelectedRoleId(null); onChange('', null); }}
            className="flex-shrink-0 text-[#B8C4DA] hover:text-slate-400 transition-colors">
            <svg width="13" height="13" viewBox="0 0 14 14" fill="none"><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>
          </button>
        )}
        <span className="flex-shrink-0 text-[#B8C4DA]"
          style={{ transform: open ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.15s', display: 'inline-flex' }}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </span>
      </div>

      {open && (
        <ul ref={listRef} role="listbox"
          className="absolute z-[200] mt-1.5 w-full bg-white border border-slate-100 rounded-xl shadow-2xl overflow-hidden"
          style={{ maxHeight: '13rem', overflowY: 'auto' }}>
          {allRoles.length > 0 ? allRoles.map((role) => {
            const isSelected = role.role_id === selectedRoleId;
            return (
              <li key={role.role_id} role="option" aria-selected={isSelected}
                onPointerDown={(e) => { e.preventDefault(); select(role); }}
                className={`flex items-center gap-2.5 px-4 py-2.5 text-sm font-semibold cursor-pointer select-none transition-colors
                  ${isSelected ? 'bg-red-50/60 text-red-500' : 'text-navy hover:bg-slate-50'}`}>
                <span className={`flex-shrink-0 w-3.5 ${isSelected ? 'text-red-500' : 'text-transparent'}`}>
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M2 7l4 4 6-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
                </span>
                <span className="flex-1">{role.role_name}</span>
                {role.seniority && (
                  <span className="text-[10px] font-extrabold uppercase tracking-wide text-slate-400 flex-shrink-0">{role.seniority}</span>
                )}
              </li>
            );
          }) : (
            <li className="px-4 py-3 text-sm text-[#91A5C6] font-semibold select-none">No roles found.</li>
          )}
        </ul>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────
   AddRequisitionDrawer
────────────────────────────────────────────── */
export default function AddRequisitionDrawer({ show, requisitionForm, setRequisitionForm, existingRequisitions = [], onAdd, onCancel }) {
  const [touched, setTouched]               = useState({});
  const [duplicateError, setDuplicateError] = useState(null);
  const [submitting, setSubmitting]         = useState(false); // ── FIX: track in-flight submission

  // Reset state when drawer opens fresh
  useEffect(() => { if (show) { setTouched({}); setDuplicateError(null); setSubmitting(false); } }, [show]);

  if (!show) return null;

  const touch    = (field) => setTouched((t) => ({ ...t, [field]: true }));
  const touchAll = () => setTouched({ role: true, quantity: true, openDate: true, fillDate: true, qualifiedCandidates: true });

  const errors  = validate(requisitionForm);
  const isValid = Object.keys(errors).length === 0;

  // ── FIX: handleSubmit is now async so it awaits onAdd before the drawer
  //         considers itself done. This ensures the parent's state update
  //         (optimistic append) completes before the drawer unmounts.
  const handleSubmit = async () => {
    touchAll();
    if (!isValid || submitting) return;

    const isDuplicate = existingRequisitions.some(
      (r) =>
        r.role?.trim().toLowerCase() === requisitionForm.role.trim().toLowerCase() &&
        (r.seniority ?? '').toLowerCase() === (requisitionForm.seniority ?? '').toLowerCase()
    );
    if (isDuplicate) {
      const label = requisitionForm.seniority
        ? `${requisitionForm.role} (${requisitionForm.seniority})`
        : requisitionForm.role;
      setDuplicateError(`"${label}" requisition already exists.`);
      return;
    }

    setDuplicateError(null);
    setSubmitting(true);

    try {
      await onAdd({ ...requisitionForm }); // ── FIX: await so parent state settles first
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 bg-black/30 backdrop-blur-[1px] z-[120]" />
      <aside className="fixed top-0 right-0 h-full w-full max-w-[640px] bg-white shadow-2xl z-[130] border-l border-navy/10 flex flex-col">

        {/* Header */}
        <div className="bg-gradient-to-r from-[#13123F] to-[#0D1046] text-white px-6 py-5 flex items-start justify-between flex-shrink-0">
          <div className="flex items-center gap-3">
            <button type="button" onClick={onCancel}
              className="w-9 h-9 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center text-white hover:bg-white/20 transition-colors" aria-label="Back">←</button>
            <div>
              <h2 className="text-3xl font-extrabold uppercase tracking-wide">Add Requisition</h2>
              <p className="mt-1 text-[12px] uppercase tracking-[0.2em] text-white/80 font-semibold">Workflow Management Module</p>
            </div>
          </div>
          <button onClick={onCancel} className="text-white/60 hover:text-white text-3xl leading-none" aria-label="Close">×</button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          <h4 className="text-3xl leading-none font-extrabold uppercase tracking-[0.08em] text-navy mb-2">New Requisition Details</h4>
          <div className="border-b border-slate-100 mb-6" />

          {/* ── Duplicate role banner ── */}
          {duplicateError && (
            <div className="mb-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3">
              <svg className="flex-shrink-0 mt-0.5" width="16" height="16" viewBox="0 0 16 16" fill="none">
                <circle cx="8" cy="8" r="7" stroke="#DC2626" strokeWidth="1.5" />
                <path d="M8 4.5v4M8 10.5v.5" stroke="#DC2626" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              <p className="text-[12px] font-extrabold uppercase tracking-[0.12em] text-red-600 leading-snug">
                {duplicateError}
              </p>
            </div>
          )}

          <div className="space-y-5">

            {/* Role */}
            <div>
              <label htmlFor="role-combobox" className="block mb-2 text-[12px] font-extrabold uppercase tracking-[0.15em] text-gray-500">Role *</label>
              <RoleCombobox
                value={requisitionForm.role}
                roleId={requisitionForm.roleId}
                hasError={!!(touched.role && errors.role)}
                onChange={(name, roleId, seniority) => { setRequisitionForm((p) => ({ ...p, role: name, roleId: roleId ?? null, seniority: seniority ?? null })); touch('role'); }}
              />
              <FieldError msg={touched.role && errors.role} />
            </div>

            {/* Quantity — full width */}
            <div>
              <label className="block mb-2 text-[12px] font-extrabold uppercase tracking-[0.15em] text-gray-500">Quantity *</label>
              <NumericInput
                value={requisitionForm.quantity} min={1} step={1}
                hasError={!!(touched.quantity && errors.quantity)}
                onChange={(v) => { setRequisitionForm((p) => ({ ...p, quantity: v })); touch('quantity'); }}
              />
              <FieldError msg={touched.quantity && errors.quantity} />
            </div>

            {/* Open Date + Fill Date */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block mb-2 text-[12px] font-extrabold uppercase tracking-[0.15em] text-gray-500">Open Date *</label>
                <input type="date" value={requisitionForm.openDate}
                  onChange={(e) => { setRequisitionForm((p) => ({ ...p, openDate: e.target.value })); touch('openDate'); }}
                  onBlur={() => touch('openDate')}
                  className={inputCls(!!(touched.openDate && errors.openDate))} />
                <FieldError msg={touched.openDate && errors.openDate} />
              </div>
              <div>
                <label className="block mb-2 text-[12px] font-extrabold uppercase tracking-[0.15em] text-gray-500">Fill Date</label>
                <input type="date" value={requisitionForm.fillDate}
                  onChange={(e) => { setRequisitionForm((p) => ({ ...p, fillDate: e.target.value })); touch('fillDate'); }}
                  onBlur={() => touch('fillDate')}
                  className={inputCls(!!(touched.fillDate && errors.fillDate))} />
                <FieldError msg={touched.fillDate && errors.fillDate} />
              </div>
            </div>

            {/* Status + Qualified Candidates */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block mb-2 text-[12px] font-extrabold uppercase tracking-[0.15em] text-gray-500">Status</label>
                <select
                  value={requisitionForm.status}
                  onChange={(e) => setRequisitionForm((p) => ({ ...p, status: e.target.value }))}
                  className="w-full h-11 rounded-xl border border-slate-100 bg-[#FBFDFF] px-4 text-base font-semibold text-navy focus:outline-none focus:ring-2 focus:ring-navy/20">
                  <option value="ongoing">Ongoing</option>
                  <option value="filled">Filled</option>
                  <option value="not_filled">Not Filled</option>
                </select>
              </div>
              <div>
                <label className="block mb-2 text-[12px] font-extrabold uppercase tracking-[0.15em] text-gray-500">Qualified Candidates</label>
                <NumericInput
                  value={requisitionForm.qualifiedCandidates} min={0} step={1}
                  hasError={!!(touched.qualifiedCandidates && errors.qualifiedCandidates)}
                  onChange={(v) => { setRequisitionForm((p) => ({ ...p, qualifiedCandidates: v })); touch('qualifiedCandidates'); }}
                />
                <FieldError msg={touched.qualifiedCandidates && errors.qualifiedCandidates} />
              </div>
            </div>

          </div>

          {/* Footer */}
          <div className="mt-10 flex items-center justify-end gap-4">
            <button type="button" onClick={onCancel} disabled={submitting}
              className="h-11 px-8 rounded-xl bg-[#F9FCFF] text-[#95A7C5] text-sm font-extrabold uppercase tracking-[0.12em] hover:bg-slate-100 transition-colors disabled:opacity-50">
              Cancel
            </button>
            <button type="button" onClick={handleSubmit} disabled={submitting}
              className={`h-11 px-10 rounded-xl text-white text-sm font-extrabold uppercase tracking-[0.12em] transition-colors ${
                isValid && !submitting ? 'bg-red-600 hover:bg-red-700 cursor-pointer' : 'bg-[#F2A4AC] cursor-not-allowed'
              }`}>
              {submitting ? 'Adding…' : 'Add Requisition'}
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
