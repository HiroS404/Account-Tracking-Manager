import React, { useEffect, useState } from 'react';
import api from '../../../utils/apiHelper';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const avatarColors = [
  'bg-indigo-500', 'bg-teal-500', 'bg-violet-500',
  'bg-rose-500',   'bg-amber-500', 'bg-cyan-500',
];

export default function ViewContactsModal({ role, onClose, onUpdated }) {
  const [talents, setTalents]               = useState([]);
  const [loadingTalents, setLoadingTalents] = useState(true);
  const [contactSearch, setContactSearch]   = useState('');

  // Delete state
  const [deleteTalent, setDeleteTalent]     = useState(null);
  const [deletingTalent, setDeletingTalent] = useState(false);

  // Edit state
  const [editTalent, setEditTalent]     = useState(null);
  const [editName, setEditName]         = useState('');
  const [editEmail, setEditEmail]       = useState('');
  const [editError, setEditError]       = useState('');
  const [savingTalent, setSavingTalent] = useState(false);

  useEffect(() => {
    async function fetchTalents() {
      const rid = role?.id ?? role?.role_id;
      if (rid == null || rid === '') {
        setTalents([]);
        setLoadingTalents(false);
        return;
      }
      try {
        setLoadingTalents(true);
        const res = await api.get(`/talents?role_id=${encodeURIComponent(String(rid))}`);
        setTalents(res.data.talents || []);
      } catch (err) {
        console.error('ViewContactsModal: failed to load talents', err.response?.data || err.message);
        setTalents([]);
      } finally {
        setLoadingTalents(false);
      }
    }
    fetchTalents();
  }, [role?.id, role?.role_id]);

  function openEdit(t) {
    setEditTalent(t);
    setEditName(t.name || '');
    setEditEmail(t.email || '');
    setEditError('');
  }

  async function handleSaveEdit() {
    if (!editName.trim())                    { setEditError('Name is required.'); return; }
    if (!editEmail.trim())                   { setEditError('Email is required.'); return; }
    if (!EMAIL_REGEX.test(editEmail.trim())) { setEditError('Please enter a valid email address.'); return; }
    setEditError('');
    setSavingTalent(true);
    try {
      await api.put(`/talents/${editTalent.talent_id}`, {
        name:  editName.trim(),
        email: editEmail.trim(),
      });
      setTalents((prev) => prev.map((t) =>
        t.talent_id === editTalent.talent_id
          ? { ...t, name: editName.trim(), email: editEmail.trim() }
          : t
      ));
      setEditTalent(null);
      onUpdated?.(`"${editName.trim()}" has been updated successfully.`);
    } catch (e) {
      setEditError(e.response?.data?.error || 'Failed to update talent.');
    } finally {
      setSavingTalent(false);
    }
  }

  const filtered = talents.filter((t) =>
    t.name?.toLowerCase().includes(contactSearch.toLowerCase()) ||
    t.email?.toLowerCase().includes(contactSearch.toLowerCase())
  );

  const getInitial = (name) => (name ? name.charAt(0).toUpperCase() : '?');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-3xl mx-4 overflow-hidden max-h-[90vh] flex flex-col">

        {/* Header */}
        <div className="bg-[#13123F] px-8 py-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center">
              <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            </div>
            <div>
              <h2 className="text-xl font-black text-white tracking-tight uppercase">{role.role} Contacts</h2>
              <p className="text-white/50 text-xs font-semibold uppercase tracking-widest mt-0.5">Talent Pool Directory</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
                <svg className="w-4 h-4 text-white/40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <input type="text" placeholder="Search talents..." value={contactSearch}
                onChange={(e) => setContactSearch(e.target.value)}
                className="pl-9 pr-4 py-2 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/40 text-sm focus:outline-none focus:ring-2 focus:ring-white/30 w-48" />
            </div>
            <button onClick={onClose} className="text-white/60 hover:text-white transition-colors p-1 cursor-pointer">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-y-auto flex-1 overflow-x-hidden">
          {loadingTalents ? (
            <div className="flex items-center justify-center py-20">
              <div className="w-8 h-8 border-4 border-gray-200 border-t-[#DB0F24] rounded-full animate-spin" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-20 text-center text-gray-400 font-medium italic">
              {contactSearch ? 'No talents match your search.' : 'No talents found for this role.'}
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-white border-b-2 border-gray-100 z-10">
                <tr>
                  {['Talent Name', 'Project Assigned', 'Email Address', 'Status', 'Actions'].map((h) => (
                    <th key={h} className="py-3 px-3 text-gray-400 font-semibold text-xs uppercase tracking-wider whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((t, i) => {
                  const isDeployed = t.status === 'deployed';
                  return (
                    <tr key={t.talent_id ?? i} className="hover:bg-gray-50 transition-colors">
                      <td className="py-4 px-3">
                        <div className="flex items-center gap-2">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0 ${avatarColors[i % avatarColors.length]}`}>
                            {getInitial(t.name)}
                          </div>
                          <span className="font-bold text-gray-900 text-sm">{t.name}</span>
                        </div>
                      </td>
                      <td className="py-4 px-3 text-gray-600 font-medium uppercase text-xs tracking-wide">
                        {t.status === 'deployed' ? (t.project_name || 'NONE') : 'NONE'}
                      </td>
                      <td className="py-4 px-3">
                        <div className="flex items-center gap-1 text-gray-600 text-sm">
                          <svg className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                          </svg>
                          <span className="truncate">{t.email || '—'}</span>
                        </div>
                      </td>
                      <td className="py-4 px-3">
                        {isDeployed ? (
                          <span className="px-2 py-1 rounded-full text-xs font-bold border border-teal-300 text-teal-700 bg-teal-50 uppercase tracking-wide whitespace-nowrap">Deployed</span>
                        ) : (
                          <span className="px-2 py-1 rounded-full text-xs font-bold border border-amber-300 text-amber-700 bg-amber-50 uppercase tracking-wide whitespace-nowrap">Not Deployed</span>
                        )}
                      </td>
                      <td className="py-4 px-3">
                        <div className="flex items-center gap-1">
                          <button onClick={() => openEdit(t)}
                            className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer">
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                          </button>
                          {/* Delete button — disabled if deployed */}
                          <button
                            onClick={() => !isDeployed && setDeleteTalent(t)}
                            disabled={isDeployed}
                            title={isDeployed ? 'Undeploy talent before deleting' : 'Delete talent'}
                            className={`p-1.5 rounded-lg transition-colors ${
                              isDeployed
                                ? 'text-gray-200 cursor-not-allowed'
                                : 'text-gray-400 hover:text-red-600 hover:bg-red-50 cursor-pointer'
                            }`}>
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer count */}
        <div className="px-8 py-3 border-t border-gray-100 bg-gray-50 text-xs text-gray-400 font-medium">
          {filtered.length} talent{filtered.length !== 1 ? 's' : ''} found
        </div>

        {/* ── Edit Talent Overlay ── */}
        {editTalent && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => !savingTalent && setEditTalent(null)} />
            <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm mx-6 overflow-hidden">
              <div className="bg-[#13123F] px-6 py-5">
                <h3 className="text-lg font-black text-white tracking-tight">EDIT TALENT</h3>
                <p className="text-white/50 text-xs font-semibold uppercase tracking-widest mt-0.5">Update name and email</p>
              </div>
              <div className="px-6 py-5 space-y-4">
                {editError && (
                  <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl px-4 py-3">{editError}</div>
                )}
                <div>
                  <label className="flex items-center gap-2 text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                    <svg className="w-3.5 h-3.5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                    Full Name <span className="text-[#DB0F24]">*</span>
                  </label>
                  <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)}
                    className="w-full px-4 py-3 border-2 border-gray-100 rounded-xl bg-gray-50 text-gray-900 focus:outline-none focus:ring-4 focus:ring-red-100 focus:border-red-400 focus:bg-white text-sm transition-all" />
                </div>
                <div>
                  <label className="flex items-center gap-2 text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                    <svg className="w-3.5 h-3.5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                    Email Address <span className="text-[#DB0F24]">*</span>
                  </label>
                  <input type="email" value={editEmail} onChange={(e) => setEditEmail(e.target.value)}
                    className="w-full px-4 py-3 border-2 border-gray-100 rounded-xl bg-gray-50 text-gray-900 focus:outline-none focus:ring-4 focus:ring-red-100 focus:border-red-400 focus:bg-white text-sm transition-all" />
                  {editEmail && !EMAIL_REGEX.test(editEmail) && (
                    <p className="mt-1.5 text-xs text-red-500 flex items-center gap-1">
                      <svg className="w-3.5 h-3.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                      </svg>
                      Please enter a valid email address (e.g. name@example.com)
                    </p>
                  )}
                </div>
              </div>
              <div className="px-6 pb-5 flex items-center justify-end gap-3">
                <button onClick={() => setEditTalent(null)} disabled={savingTalent}
                  className="px-5 py-2.5 text-sm font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-50">
                  Cancel
                </button>
                <button onClick={handleSaveEdit} disabled={savingTalent}
                  className="px-6 py-2.5 bg-[#DB0F24] hover:bg-red-700 disabled:opacity-50 text-white text-sm font-black uppercase tracking-wider rounded-xl shadow transition-colors cursor-pointer">
                  {savingTalent ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── Delete Talent Overlay ── */}
        {deleteTalent && (
          <div className="absolute inset-0 z-10 flex items-center justify-center rounded-2xl">
            <div className="absolute inset-0 bg-black/40 rounded-2xl" onClick={() => !deletingTalent && setDeleteTalent(null)} />
            <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm mx-6 overflow-hidden">
              <div className="bg-[#13123F] px-6 py-5">
                <h3 className="text-lg font-black text-white tracking-tight">DELETE TALENT</h3>
                <p className="text-white/50 text-xs font-semibold uppercase tracking-widest mt-0.5">This action cannot be undone</p>
              </div>
              <div className="px-6 py-5 flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
                  <svg className="w-5 h-5 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                  </svg>
                </div>
                <div>
                  <p className="text-gray-900 font-semibold text-sm">
                    Remove <span className="text-[#DB0F24]">{deleteTalent.name}</span> from the talent pool?
                  </p>
                  <p className="text-gray-500 text-xs mt-1">This will archive this talent record.</p>
                </div>
              </div>
              <div className="px-6 pb-5 flex items-center justify-between gap-3">
                <button onClick={() => setDeleteTalent(null)} disabled={deletingTalent}
                  className="px-5 py-2.5 text-sm font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-50">
                  Cancel
                </button>
                <button disabled={deletingTalent} onClick={async () => {
                  setDeletingTalent(true);
                  try {
                    const name = deleteTalent.name;
                    await api.delete(`/talents/${deleteTalent.talent_id}`);
                    setTalents((prev) => prev.filter((t) => t.talent_id !== deleteTalent.talent_id));
                    setDeleteTalent(null);
                    onUpdated?.(`"${name}" has been removed from the talent pool.`);
                  } catch (e) {
                    alert(e.response?.data?.error || 'Failed to delete talent.');
                  } finally {
                    setDeletingTalent(false);
                  }
                }} className="px-6 py-2.5 bg-[#DB0F24] hover:bg-red-700 disabled:opacity-50 text-white text-sm font-black uppercase tracking-wider rounded-xl shadow transition-colors cursor-pointer">
                  {deletingTalent ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}