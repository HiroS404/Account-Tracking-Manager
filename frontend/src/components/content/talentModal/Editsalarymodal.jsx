import React, { useState } from 'react';
import api from '../../../utils/apiHelper';
import { formatSeniority, formatSalaryRange } from '../../../utils/talentUtils';

export default function EditSalaryModal({ role, onClose, onUpdated }) {
  const [salaryMin, setSalaryMin]   = useState(role.salary_min ? String(role.salary_min) : '');
  const [salaryMax, setSalaryMax]   = useState(role.salary_max ? String(role.salary_max) : '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError]           = useState('');
  async function handleSubmit() {
    const min = parseFloat(salaryMin);
    const max = parseFloat(salaryMax);
    if (!salaryMin || isNaN(min) || min <= 0) { setError('Please enter a valid minimum salary.'); return; }
    if (!salaryMax || isNaN(max) || max <= 0) { setError('Please enter a valid maximum salary.'); return; }
    if (min >= max) { setError('Minimum salary must be less than maximum salary.'); return; }
    setError('');
    setSubmitting(true);
    try {
      await api.put(`/roles/${role.id}`, {
        role_name:        role.role,
        seniority:        role.seniority,
        salary_range_min: min,
        salary_range_max: max,
      });
      const roleName = `${role.role}${role.seniority ? ` - ${formatSeniority(role.seniority)}` : ''}`;
      onUpdated(`Salary range for "${roleName}" updated successfully.`);
      onClose();
    } catch (e) {
      setError(e.response?.data?.error || 'Failed to update salary range.');
    } finally {
      setSubmitting(false);
    }
  }

  const minVal      = parseFloat(salaryMin);
  const maxVal      = parseFloat(salaryMax);
  const showPreview = !isNaN(minVal) && !isNaN(maxVal) && minVal > 0 && maxVal > 0 && minVal < maxVal;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm mx-4 overflow-hidden">

        {/* Header */}
        <div className="bg-[#13123F] px-8 py-6">
          <button onClick={onClose} className="absolute top-4 right-4 text-white/60 hover:text-white transition-colors cursor-pointer">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
          <h2 className="text-xl font-black text-white tracking-tight">EDIT SALARY RANGE</h2>
          <p className="text-white/50 text-xs font-semibold uppercase tracking-widest mt-1">
            {role.role}{role.seniority ? ` — ${formatSeniority(role.seniority)}` : ''}
          </p>
        </div>

        {/* Body */}
        <div className="px-8 py-6 space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl px-4 py-3">{error}</div>
          )}
          {/* Min */}
          <div>
            <label className="flex items-center gap-2 text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
              Minimum Salary (USD) <span className="text-[#DB0F24]">*</span>
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-4 flex items-center text-gray-400 font-semibold text-sm">$</span>
              <input type="number" min="0" placeholder="e.g. 50000" value={salaryMin}
                onChange={(e) => setSalaryMin(e.target.value)}
                className="w-full pl-8 pr-4 py-3 border-2 border-gray-100 rounded-xl bg-gray-50 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-4 focus:ring-red-100 focus:border-red-400 focus:bg-white text-sm transition-all" />
            </div>
          </div>

          {/* Max */}
          <div>
            <label className="flex items-center gap-2 text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
              Maximum Salary (USD) <span className="text-[#DB0F24]">*</span>
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-4 flex items-center text-gray-400 font-semibold text-sm">$</span>
              <input type="number" min="0" placeholder="e.g. 80000" value={salaryMax}
                onChange={(e) => setSalaryMax(e.target.value)}
                className="w-full pl-8 pr-4 py-3 border-2 border-gray-100 rounded-xl bg-gray-50 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-4 focus:ring-red-100 focus:border-red-400 focus:bg-white text-sm transition-all" />
            </div>
          </div>

          {/* Preview */}
          {showPreview && (
            <div className="bg-gray-50 rounded-xl px-4 py-3 border border-gray-100">
              <p className="text-xs text-gray-400 font-semibold uppercase tracking-wider mb-1">Monthly Range</p>
              <p className="text-gray-900 font-bold text-sm">{formatSalaryRange(minVal, maxVal)}</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-8 pb-6 flex items-center justify-end gap-3">
          {/* Cancel — consistent bordered style */}
          <button onClick={onClose}
            className="px-5 py-2.5 text-sm font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-50">
            Cancel
          </button>
          <button onClick={handleSubmit} disabled={submitting}
            className="px-8 py-2.5 bg-[#DB0F24] hover:bg-red-700 disabled:opacity-50 text-white text-sm font-black uppercase tracking-wider rounded-xl shadow transition-colors cursor-pointer">
            {submitting ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
}