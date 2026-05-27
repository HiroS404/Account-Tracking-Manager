import React, { useState, useEffect } from 'react';
import api from '../../../utils/apiHelper';
import { formatSeniority } from '../../../utils/talentUtils';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;


export default function AddTalentModal({ roles, onClose, onCreated }) {
  const [roleId, setRoleId]                     = useState('');
  const [fullName, setFullName]                 = useState('');
  const [email, setEmail]                       = useState('');
  const [projects, setProjects]                 = useState([]);
  const [projectId, setProjectId]               = useState('');
  const [loadingProjects, setLoadingProjects]   = useState(false);
  const [submitting, setSubmitting]             = useState(false);
  const [error, setError]                       = useState('');

  useEffect(() => {
    if (!roleId) { setProjects([]); setProjectId(''); return; }
    setLoadingProjects(true);
    setProjectId('');
    api.get('/projects', { params: { role_id: roleId } })
      .then(res => setProjects(res.data.projects || []))
      .catch(() => setProjects([]))
      .finally(() => setLoadingProjects(false));
  }, [roleId]);

  const isFormValid = roleId && fullName.trim() && email.trim() && EMAIL_REGEX.test(email.trim());

async function handleSubmit() {
  if (!roleId)                         { setError('Strategic role is required.'); return; }
  if (!fullName.trim())                { setError('Full name is required.'); return; }
  if (!email.trim())                   { setError('Email address is required.'); return; }
  if (!EMAIL_REGEX.test(email.trim())) { setError('Please enter a valid email address.'); return; }
  setError('');
  setSubmitting(true);
  try {
    const res = await api.post('/talents', {
      role_id:    Number(roleId),
      name:       fullName.trim(),
      email:      email.trim(),
      project_id: projectId ? Number(projectId) : null,
    });
    const wasRestored = res.data?.restored === true;
    const message = wasRestored
      ? 'Talent has been restored and re-added to the pool.'
      : 'Talent has been successfully added to the pool.';
    onCreated(message);
    onClose();
  } catch (e) {
    const status = e.response?.status;
    const msg    = e.response?.data?.error;
    if (status === 409) {
      setError(msg || 'This talent already exists in this role.');
    } else {
      setError(msg || 'Failed to add talent.');
    }
  } finally {
    setSubmitting(false);
  }
}

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center">
        <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
        <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg mx-4 overflow-hidden">

          {/* Header */}
          <div className="bg-[#13123F] px-8 py-6">
            <button onClick={onClose}
              className="absolute top-4 right-4 text-white/60 hover:text-white transition-colors cursor-pointer">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
            <h2 className="text-xl font-black text-white tracking-tight">ADD NEW TALENT</h2>
            <p className="text-white/50 text-xs font-semibold uppercase tracking-widest mt-1">Strategic Resource Allocation</p>
          </div>

          {/* Body */}
          <div className="px-8 py-6 space-y-5">
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl px-4 py-3">{error}</div>
            )}

            {/* Strategic Role */}
            <div>
              <label className="flex items-center gap-2 text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                Strategic Role <span className="text-[#DB0F24]">*</span>
              </label>
              <div className="relative">
                <select value={roleId} onChange={(e) => setRoleId(e.target.value)}
                  className="w-full px-4 py-3 border-2 border-gray-100 rounded-xl bg-gray-50 text-gray-900 focus:outline-none focus:ring-4 focus:ring-red-100 focus:border-red-400 focus:bg-white text-sm transition-all appearance-none cursor-pointer">
                  <option value="">Select Strategic Role</option>
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.role}{r.seniority ? ` - ${formatSeniority(r.seniority)}` : ''}
                    </option>
                  ))}
                </select>
                <div className="absolute inset-y-0 right-3 flex items-center pointer-events-none">
                  <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </div>
            </div>

            {/* Full Name + Project Assigned */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="flex items-center gap-2 text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                  <svg className="w-3.5 h-3.5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                  Full Name <span className="text-[#DB0F24]">*</span>
                </label>
                <input type="text" placeholder="e.g. John Doe" value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-4 py-3 border-2 border-gray-100 rounded-xl bg-gray-50 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-4 focus:ring-red-100 focus:border-red-400 focus:bg-white text-sm transition-all" />
              </div>
              <div>
                <label className="flex items-center gap-2 text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                  <svg className="w-3.5 h-3.5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                  Project Assigned
                </label>
                <div className="relative">
                  <select value={projectId} onChange={(e) => setProjectId(e.target.value)}
                    disabled={!roleId || loadingProjects}
                    className="w-full px-4 py-3 border-2 border-gray-100 rounded-xl bg-gray-50 text-gray-900 focus:outline-none focus:ring-4 focus:ring-red-100 focus:border-red-400 focus:bg-white text-sm transition-all appearance-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed">
                    {!roleId ? (
                      <option value="">Select a role first</option>
                    ) : loadingProjects ? (
                      <option value="">Loading...</option>
                    ) : projects.length === 0 ? (
                      <option value="">No projects available</option>
                    ) : (
                      <>
                        <option value="">None</option>
                        {projects.map((p) => (
                          <option key={p.project_id} value={p.project_id}>
                            {p.account_name ? `${p.account_name} — ${p.project_name}` : p.project_name}
                          </option>
                        ))}
                      </>
                    )}
                  </select>
                  <div className="absolute inset-y-0 right-3 flex items-center pointer-events-none">
                    {loadingProjects ? (
                      <div className="w-4 h-4 border-2 border-gray-300 border-t-red-500 rounded-full animate-spin" />
                    ) : (
                      <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    )}
                  </div>
                </div>
                {roleId && !loadingProjects && projects.length === 0 && (
                  <p className="mt-1.5 text-xs text-amber-500 flex items-center gap-1">
                    <svg className="w-3.5 h-3.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                    </svg>
                    No active projects need this role right now.
                  </p>
                )}
              </div>
            </div>

            {/* Email */}
            <div>
              <label className="flex items-center gap-2 text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                <svg className="w-3.5 h-3.5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
                Email Address <span className="text-[#DB0F24]">*</span>
              </label>
              <input type="email" placeholder="email@example.com" value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-3 border-2 border-gray-100 rounded-xl bg-gray-50 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-4 focus:ring-red-100 focus:border-red-400 focus:bg-white text-sm transition-all" />
              {email && !EMAIL_REGEX.test(email) && (
                <p className="mt-1.5 text-xs text-red-500 flex items-center gap-1">
                  <svg className="w-3.5 h-3.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                  </svg>
                  Please enter a valid email address (e.g. name@example.com)
                </p>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="px-8 pb-6 flex items-center justify-end gap-3">
            <button onClick={onClose}
              className="px-5 py-2.5 text-sm font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-50">
              Cancel
            </button>
            <button onClick={handleSubmit} disabled={submitting || !isFormValid}
              className={`px-8 py-2.5 text-white text-sm font-black uppercase tracking-wider rounded-xl shadow transition-all cursor-pointer
                ${isFormValid && !submitting
                  ? 'bg-[#DB0F24] hover:bg-red-700 opacity-100'
                  : 'bg-[#DB0F24] opacity-40 cursor-not-allowed'}`}>
              {submitting ? 'Adding...' : 'Add Talent'}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}