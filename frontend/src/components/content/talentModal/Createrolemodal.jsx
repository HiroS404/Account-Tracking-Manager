import React, { useState } from 'react';
import api from '../../../utils/apiHelper';

export default function CreateRoleModal({ onClose, onCreated }) {
  const [roleName, setRoleName]     = useState('');
  const [seniority, setSeniority]   = useState('');
  const [salaryMin, setSalaryMin]   = useState('');
  const [salaryMax, setSalaryMax]   = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError]           = useState('');

  const seniorityOptions = ['junior', 'mid', 'senior', 'lead', 'principal'];
  const seniorityLabels  = { junior: 'Junior', mid: 'Mid-Level', senior: 'Senior', lead: 'Lead', principal: 'Principal' };

  const previewMin = salaryMin ? Number(salaryMin) : null;
  const previewMax = salaryMax ? Number(salaryMax) : null;
  const salaryPreview = previewMin && previewMax
    ? `$${previewMin.toLocaleString()} – $${previewMax.toLocaleString()} / mo`
    : previewMin ? `$${previewMin.toLocaleString()}+ / mo`
    : previewMax ? `Up to $${previewMax.toLocaleString()} / mo`
    : null;

  const isFormValid = roleName.trim() && seniority;

async function handleSubmit() {
  if (!roleName.trim()) { setError('Role name is required.'); return; }
  if (!seniority)       { setError('Seniority is required.'); return; }
  if (salaryMin && salaryMax && Number(salaryMin) >= Number(salaryMax)) {
    setError('Minimum salary must be less than maximum salary.'); return;
  }
  setError('');
  setSubmitting(true);
  try {
    const res = await api.post('/roles', {
      role_name:        roleName.trim(),
      seniority,
      salary_range_min: salaryMin ? Number(salaryMin) : null,
      salary_range_max: salaryMax ? Number(salaryMax) : null,
    });

    const wasRestored = res.data?.restored === true;
    const talentCount = res.data?.talent_count ?? 0;
    const message = wasRestored
      ? `Role restored successfully${talentCount > 0 ? ` with ${talentCount} existing talent${talentCount !== 1 ? 's' : ''}` : ''}.`
      : 'Role created successfully!';
    onCreated(message);
    onClose();
  } catch (e) {
    setError(e.response?.data?.error || 'Failed to create role.');
  } finally {
    setSubmitting(false);
  }
}

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 overflow-hidden">

        {/* Header */}
        <div className="bg-[#13123F] px-8 py-6">
          <button onClick={onClose} className="absolute top-4 right-4 text-white/60 hover:text-white transition-colors cursor-pointer">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
          <h2 className="text-xl font-black text-white tracking-tight">CREATE STRATEGIC ROLE</h2>
          <p className="text-white/50 text-xs font-semibold uppercase tracking-widest mt-1">Enterprise Talent Architecture</p>
        </div>

        {/* Body */}
        <div className="px-8 py-6 space-y-5">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl px-4 py-3">{error}</div>
          )}
          {/* Role Name */}
          <div>
            <label className="flex items-center gap-2 text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
              <svg className="w-4 h-4 text-[#DB0F24]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
              Role Name <span className="text-[#DB0F24]">*</span>
            </label>
            <input type="text" placeholder="e.g. Cloud Architect" value={roleName}
              onChange={(e) => setRoleName(e.target.value)}
              className="w-full px-4 py-3 border-2 border-gray-100 rounded-xl bg-gray-50 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-4 focus:ring-red-100 focus:border-red-400 focus:bg-white text-sm transition-all" />
          </div>

          {/* Seniority */}
          <div>
            <label className="flex items-center gap-2 text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
              Seniority <span className="text-[#DB0F24]">*</span>
            </label>
            <div className="relative">
              <select value={seniority} onChange={(e) => setSeniority(e.target.value)}
                className="w-full px-4 py-3 border-2 border-gray-100 rounded-xl bg-gray-50 text-gray-900 focus:outline-none focus:ring-4 focus:ring-red-100 focus:border-red-400 focus:bg-white text-sm transition-all appearance-none cursor-pointer">
                <option value="">Select Seniority</option>
                {seniorityOptions.map((s) => (
                  <option key={s} value={s}>{seniorityLabels[s]}</option>
                ))}
              </select>
              <div className="absolute inset-y-0 right-3 flex items-center pointer-events-none">
                <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </div>
          </div>

          {/* Salary Range */}
          <div>
            <label className="flex items-center gap-2 text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
              <svg className="w-4 h-4 text-[#DB0F24]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Salary Range{' '}
              <span className="text-gray-400 font-normal normal-case tracking-normal">(Monthly)</span>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <div className="relative">
                <span className="absolute inset-y-0 left-3 flex items-center text-gray-400 text-sm font-semibold pointer-events-none">$</span>
                <input type="number" placeholder="Min e.g. 50000" value={salaryMin}
                  onChange={(e) => setSalaryMin(e.target.value)} min="0"
                  className="w-full pl-7 pr-4 py-3 border-2 border-gray-100 rounded-xl bg-gray-50 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-4 focus:ring-red-100 focus:border-red-400 focus:bg-white text-sm transition-all" />
              </div>
              <div className="relative">
                <span className="absolute inset-y-0 left-3 flex items-center text-gray-400 text-sm font-semibold pointer-events-none">$</span>
                <input type="number" placeholder="Max e.g. 80000" value={salaryMax}
                  onChange={(e) => setSalaryMax(e.target.value)} min="0"
                  className="w-full pl-7 pr-4 py-3 border-2 border-gray-100 rounded-xl bg-gray-50 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-4 focus:ring-red-100 focus:border-red-400 focus:bg-white text-sm transition-all" />
              </div>
            </div>
            {salaryPreview && (
              <div className="mt-2 flex items-center gap-2 text-xs text-gray-500">
                <svg className="w-3.5 h-3.5 text-green-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                </svg>
                <span>Monthly range: <span className="font-semibold text-gray-700">{salaryPreview}</span></span>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-8 pb-6 flex items-center justify-end gap-3">
          {/* Cancel — consistent bordered style */}
          <button onClick={onClose}
            className="px-5 py-2.5 text-sm font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-50">
            Cancel
          </button>
          {/* Submit — lower opacity when required fields empty */}
          <button onClick={handleSubmit} disabled={submitting || !isFormValid}
            className={`px-8 py-2.5 text-white text-sm font-black uppercase tracking-wider rounded-xl shadow transition-all cursor-pointer
              ${isFormValid && !submitting
                ? 'bg-[#DB0F24] hover:bg-red-700 opacity-100'
                : 'bg-[#DB0F24] opacity-40 cursor-not-allowed'}`}>
            {submitting ? 'Creating...' : 'Create Role'}
          </button>
        </div>
      </div>
    </div>
  );
}