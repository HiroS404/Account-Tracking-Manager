import React, { useState, useEffect } from 'react';

/* ── tiny helper: red error message under a field ── */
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

const fieldCls = (hasError) =>
  `w-full h-11 rounded-xl border px-4 text-base font-semibold text-navy bg-[#FBFDFF] placeholder:text-[#B8C4DA] focus:outline-none focus:ring-2 transition-all ${
    hasError
      ? 'border-red-400 focus:ring-red-200 bg-red-50/30'
      : 'border-slate-100 focus:ring-red-200'
  }`;

function validate(form) {
  const errors = {};
  if (!form.name.trim())   errors.name      = 'Project name is required.';
  if (!form.startDate)     errors.startDate = 'Start date is required.';
  if (form.startDate && form.endDate && form.endDate < form.startDate)
    errors.endDate = 'End date must be on or after start date.';
  return errors;
}

export default function EditProjectDrawer({ show, project, onSave, onCancel, onClose }) {
  const [form, setForm]       = useState({ name: '', startDate: '', endDate: '', status: 'ongoing' });
  const [touched, setTouched] = useState({});
  const [apiError, setApiError] = useState('');

  useEffect(() => {
    if (project) {
      setForm({
        name:      project.name       || '',
        startDate: project.start_date || '',
        endDate:   project.end_date   || '',
        status:    project.stored_status || project.status || 'ongoing',
      });
      setTouched({});
      setApiError('');
    }
  }, [project]);

  if (!show) return null;

  const touch    = (field) => setTouched((t) => ({ ...t, [field]: true }));
  const touchAll = () => setTouched({ name: true, startDate: true });

  const errors  = validate(form);
  const isValid = Object.keys(errors).length === 0;

  const handleSubmit = async () => {
    touchAll();
    if (!isValid) return;
    try {
      await onSave({ ...form });
    } catch (err) {
      setApiError(err.message || 'A project with this name already exists.');
    }
  };

  return (
    <>
      <div className="fixed inset-0 bg-black/30 backdrop-blur-[1px] z-[100]" onClick={onCancel} />
      <aside className="fixed top-0 right-0 h-full w-full max-w-[640px] bg-white shadow-2xl z-[110] border-l border-navy/10 flex flex-col">

        {/* Header */}
        <div className="bg-gradient-to-r from-[#13123F] to-[#0D1046] text-white px-6 py-5 flex items-start justify-between flex-shrink-0">
          <div className="flex items-center gap-3">
            <button type="button" onClick={onCancel}
              className="w-9 h-9 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center text-white hover:bg-white/20 transition-colors" aria-label="Back">
              ←
            </button>
            <div>
              <h2 className="text-3xl font-extrabold uppercase tracking-wide">Edit Project</h2>
              <p className="mt-1 text-[12px] uppercase tracking-[0.2em] text-white/80 font-semibold">Workflow Management Module</p>
            </div>
          </div>
          <button onClick={onClose} className="text-white/60 hover:text-white text-3xl leading-none" aria-label="Close">×</button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          <h4 className="text-3xl leading-none font-extrabold uppercase tracking-[0.08em] text-navy mb-2">Project Details</h4>
          <div className="border-b border-slate-100 mb-6" />

          <div className="space-y-5">

            {/* Project Name */}
            <div>
              <label className="block mb-2 text-[12px] font-extrabold uppercase tracking-[0.15em] text-gray-500">Project Name *</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => { setForm((p) => ({ ...p, name: e.target.value })); touch('name'); setApiError(''); }}
                onBlur={() => touch('name')}
                placeholder="e.g. Q1 Talent Expansion"
                className={fieldCls((touched.name && errors.name) || apiError)}
              />
              <FieldError msg={(touched.name && errors.name) || apiError} />
            </div>

            {/* Start Date + End Date */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block mb-2 text-[12px] font-extrabold uppercase tracking-[0.15em] text-gray-500">Start Date *</label>
                <input
                  type="date"
                  value={form.startDate}
                  onChange={(e) => { setForm((p) => ({ ...p, startDate: e.target.value })); touch('startDate'); }}
                  onBlur={() => touch('startDate')}
                  className={fieldCls(touched.startDate && errors.startDate)}
                />
                <FieldError msg={touched.startDate && errors.startDate} />
              </div>
              <div>
                <label className="block mb-2 text-[12px] font-extrabold uppercase tracking-[0.15em] text-gray-500">End Date</label>
                <input
                  type="date"
                  value={form.endDate}
                  onChange={(e) => { setForm((p) => ({ ...p, endDate: e.target.value })); touch('endDate'); }}
                  onBlur={() => touch('endDate')}
                  className={fieldCls(touched.endDate && errors.endDate)}
                />
                <FieldError msg={touched.endDate && errors.endDate} />
              </div>
            </div>

            {/* Status */}
            <div>
              <label className="block mb-2 text-[12px] font-extrabold uppercase tracking-[0.15em] text-gray-500">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
                className="w-full h-11 rounded-xl border border-slate-100 bg-[#FBFDFF] px-4 text-base font-semibold text-navy focus:outline-none focus:ring-2 focus:ring-navy/20"
              >
                <option value="ongoing">Ongoing</option>
                <option value="on hold">On Hold</option>
                <option value="cancelled">Cancelled</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>

          {/* Footer */}
          <div className="mt-10 flex items-center justify-end gap-4">
            <button type="button" onClick={onCancel}
              className="h-11 px-8 rounded-xl bg-[#F9FCFF] text-[#95A7C5] text-sm font-extrabold uppercase tracking-[0.12em] hover:bg-slate-100 transition-colors">
              Cancel
            </button>
            <button type="button" onClick={handleSubmit}
              className={`h-11 px-10 rounded-xl text-white text-sm font-extrabold uppercase tracking-[0.12em] transition-colors ${
                isValid ? 'bg-red-600 hover:bg-red-700 cursor-pointer' : 'bg-[#F2A4AC] cursor-not-allowed'
              }`}>
              Save Changes
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
