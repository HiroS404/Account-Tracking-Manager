import React, { useState } from 'react';
import api from '../../../utils/apiHelper';
import AssignContractorDrawer from './assignContractor';
import EditContractorDrawer from './editContractorDrawer';
import AddRequisitionDrawer from './addRequisitionDrawer';

/* ── small shared icon buttons ── */
const EditIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
    <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
  </svg>
);

const TrashIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="3 6 5 6 21 6" />
    <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
    <path d="M10 11v6M14 11v6" />
    <path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2" />
  </svg>
);

const RoleIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
    stroke="#DB0F24" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </svg>
);

const ContractorIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
    stroke="#0d9488" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <line x1="19" y1="8" x2="19" y2="14" />
    <line x1="22" y1="11" x2="16" y2="11" />
  </svg>
);

const DeployedIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
    stroke="#0d9488" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M23 21v-2a4 4 0 00-3-3.87" />
    <path d="M16 3.13a4 4 0 010 7.75" />
  </svg>
);

const DeleteProjectIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="3 6 5 6 21 6" />
    <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
    <path d="M10 11v6M14 11v6" />
    <path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2" />
  </svg>
);

const STATUS_STYLES = {
  'not_filled': 'bg-slate-100 text-slate-500',
  'ongoing':    'bg-amber-50 text-amber-600 border border-amber-200',
  'filled':     'bg-emerald-50 text-emerald-600 border border-emerald-200',
};

const STATUS_LABELS = {
  'not_filled': 'Not Filled',
  'ongoing':    'Ongoing',
  'filled':     'Filled',
};

function ConfirmDialog({ message, detail, onConfirm, onCancel }) {
  return (
    <>
      <div className="fixed inset-0 bg-black/50 backdrop-blur-[2px] z-[300]" onClick={onCancel} />
      <div className="fixed inset-0 z-[310] flex items-center justify-center px-4">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm border border-slate-100 overflow-hidden">
          <div className="px-6 pt-6 pb-4 flex flex-col items-center text-center gap-3">
            <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center flex-shrink-0">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none"
                stroke="#DC2626" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
                <path d="M10 11v6M14 11v6" />
                <path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2" />
              </svg>
            </div>
            <p className="text-base font-extrabold text-navy uppercase tracking-wide leading-snug">
              {message}
            </p>
            {detail && (
              <p className="text-sm font-semibold text-slate-400 leading-relaxed">
                {detail}
              </p>
            )}
          </div>
          <div className="border-t border-slate-100 mx-6" />
          <div className="px-6 py-4 flex items-center justify-end gap-3">
            <button type="button" onClick={onCancel}
              className="h-10 px-6 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-500 text-sm font-extrabold uppercase tracking-[0.12em] transition-colors">
              Cancel
            </button>
            <button type="button" onClick={onConfirm}
              className="h-10 px-6 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-extrabold uppercase tracking-[0.12em] transition-colors">
              Delete
            </button>
          </div>
        </div>
      </div>
    </>
  );
}


export default function ProjectDetailsDrawer({
  show,
  selectedProject,
  setSelectedProject,
  drawerProjects,
  setDrawerProjects,
  editingRequisition,
  setEditingRequisition,
  showEditRequisitionModal,
  setShowEditRequisitionModal,
  onAddRequisition,
  onClose,
  onBack,
  onSuccess,
  onProjectDeleted,
}) {
  const isDeployedConsultant = (status) => {
    const normalized = (status || '').toString().toLowerCase();
    return normalized === 'active' || normalized === 'ended' || normalized === 'deployed';
  };

  const [assignTarget, setAssignTarget]         = useState(null);
  const [showAssignDrawer, setShowAssignDrawer] = useState(false);

  const [editingContractor, setEditingContractor]               = useState(null);
  const [showEditContractorDrawer, setShowEditContractorDrawer] = useState(false);

  const [confirm, setConfirm] = useState(null);

  const [showAddRequisitionDrawer, setShowAddRequisitionDrawer] = useState(false);
  const [requisitionForm, setRequisitionForm] = useState({
    role: '', roleId: null, quantity: 1, status: 'ongoing',
    openDate: '', fillDate: '', qualifiedCandidates: 0,
  });



  const askConfirm = (message, detail, onConfirm) =>
    setConfirm({ message, detail, onConfirm });
  const closeConfirm = () => setConfirm(null);

  if (!show || !selectedProject) return null;

  const requisitions = selectedProject.requisitions || [];

  // Treat legacy "active" consultants as deployed for backward compatibility
  const deployedTalents = requisitions.flatMap((req) =>
    (req.contractors || [])
      .filter((c) => isDeployedConsultant(c.status))
      .map((c) => c.talentName ?? c.talent_name ?? '')
  ).filter(Boolean);

  // ── Formats an ISO/YYYY-MM-DD date string to DD-MM-YYYY for display ──
  const formatDate = (dateStr) => {
    if (!dateStr) return null;
    const [year, month, day] = dateStr.split('-');
    if (!year || !month || !day) return dateStr;
    return `${day}-${month}-${year}`;
  };

  const getDurationText = () => {
    const start = selectedProject.start_date;
    const end = selectedProject.end_date;
    if (!start || !end) return '';
    const startDate = new Date(start);
    const endDate = new Date(end);
    let years  = endDate.getFullYear() - startDate.getFullYear();
    let months = endDate.getMonth()    - startDate.getMonth();
    if (months < 0) { years -= 1; months += 12; }
    const totalMonths = years * 12 + months;
    if (totalMonths <= 0) return '';
    if (years === 0) return `(${totalMonths} month${totalMonths > 1 ? 's' : ''})`;
    if (months === 0) return `(${years} year${years > 1 ? 's' : ''})`;
    return `(${years} year${years > 1 ? 's' : ''}, ${months} month${months > 1 ? 's' : ''})`;
  };

  const handleDeleteProject = () => {
    askConfirm(
      'Delete this project?',
      `"${selectedProject.name}" and all its requisitions will be permanently removed.`,
      async () => {
        try {
          await api.delete(`/projects/${selectedProject.project_id}`);
        } catch (err) {
          console.error('Failed to delete project:', err);
        }
        const remaining = drawerProjects.filter((p) => p.project_id !== selectedProject.project_id);
        setDrawerProjects(remaining);
        const stillActive = remaining.some(p => p.status === 'ongoing' || p.status === 'on hold');
        if (onProjectDeleted) onProjectDeleted(stillActive ? 'active' : 'inactive');
        closeConfirm();
        if (onSuccess) onSuccess(`"${selectedProject.name}" has been successfully deleted.`);
        onBack();
      }
    );
  };

  const handleDeleteRequisition = (reqToDelete) => {
    askConfirm(
      'Delete this requisition?',
      `"${reqToDelete.role}" will be permanently removed along with any assigned consultants.`,
      async () => {
        try {
          await api.delete(`/requisitions/${reqToDelete.requisition_id}`);
          setSelectedProject((prev) => ({
            ...prev,
            requisitions: prev.requisitions.filter((r) => r !== reqToDelete),
          }));
        } catch (err) {
          console.error('Failed to delete requisition:', err);
        }
        closeConfirm();
        if (onSuccess) onSuccess(`Requisition "${reqToDelete.role}" has been successfully deleted.`);
      }
    );
  };

  const handleAssignContractor = (requisition) => {
    setAssignTarget(requisition);
    setShowAssignDrawer(true);
  };

  const handleAssignSubmit = async (formData) => {
    if (!assignTarget?.requisition_id) return;
    const targetReqId = assignTarget.requisition_id;
    const tid = formData.talentId;
    const talentIdNum = tid === '' || tid === undefined || tid === null ? null : Number(tid);
    try {
      const res = await api.post('/consultants', {
        project_id:      selectedProject.project_id,
        requisition_id:  targetReqId,
        role_id:         assignTarget.role_id,
        talent_id:       Number.isNaN(talentIdNum) ? null : talentIdNum,
        bill_rate:       formData.billRate,
        buy_rate:        formData.buyRate,
        de_minimis:      formData.deminimis,
        duration_months: formData.duration,
        start_date:      formData.startDate,
        end_date:        formData.endDate || null,
        status:          formData.status,
      });
      const created = res.data;
      setSelectedProject((prev) => ({
        ...prev,
        requisitions: prev.requisitions.map((r) => {
          if (r.requisition_id !== targetReqId) return r;
          const existing = r.contractors || [];
          return { ...r, contractors: [...existing, created] };
        }),
      }));
      setShowAssignDrawer(false);
      setAssignTarget(null);
      if (onSuccess) onSuccess('Consultant assigned successfully.');
    } catch (err) {
      console.error('Failed to assign consultant:', err);
      const msg = err.response?.data?.error || err.message || 'Failed to assign consultant.';
      window.alert(msg);
    }
  };

  const handleEditContractor = (contractor) => {
    setEditingContractor(contractor);
    setShowEditContractorDrawer(true);
  };

  const handleSaveContractor = async (updatedData) => {
    const consultantId = editingContractor.consultant_id ?? editingContractor.consultantId;
    try {
      const res = await api.put(`/consultants/${consultantId}`, {
        talent_id:       updatedData.talentId || null,
        bill_rate:       updatedData.billRate,
        buy_rate:        updatedData.buyRate,
        de_minimis:      updatedData.deminimis,
        duration_months: updatedData.duration,
        start_date:      updatedData.startDate,
        end_date:        updatedData.endDate || null,
        status:          updatedData.status,
      });
      setSelectedProject((prev) => ({
        ...prev,
        requisitions: prev.requisitions.map((req) => ({
          ...req,
          contractors: (req.contractors || []).map((c) =>
            c === editingContractor ? { ...c, ...res.data } : c
          ),
        })),
      }));
    } catch (err) {
      console.error('Failed to update consultant:', err);
    }
    setShowEditContractorDrawer(false);
    setEditingContractor(null);
    if (onSuccess) onSuccess('Consultant has been updated.');
  };

  const handleDeleteContractor = (reqRef, contractorToDelete) => {
    const name = contractorToDelete.talentName ?? contractorToDelete.talent_name ?? 'this contractor';
    askConfirm(
      'Remove this contractor?',
      `${name} will be unassigned from the requisition.`,
      async () => {
        const consultantId = contractorToDelete.consultant_id ?? contractorToDelete.consultantId;
        try {
          await api.delete(`/consultants/${consultantId}`);
        } catch (err) {
          console.error('Failed to delete consultant:', err);
        }
        setSelectedProject((prev) => ({
          ...prev,
          requisitions: prev.requisitions.map((r) =>
            r === reqRef
              ? { ...r, contractors: (r.contractors || []).filter((c) => c !== contractorToDelete) }
              : r
          ),
        }));
        closeConfirm();
        if (onSuccess) onSuccess(`"${name}" has been successfully removed.`);
      }
    );
  };

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/30 backdrop-blur-[1px] z-[100]" />

      {/* ── Project Details Drawer ── */}
      <aside className="fixed top-0 right-0 h-full w-full max-w-[640px] bg-white shadow-2xl z-[120] border-l border-navy/10 flex flex-col">

        {/* Header */}
         <div className="bg-gradient-to-r from-[#13123F] to-[#0D1046] text-white px-6 py-5 flex items-start justify-between flex-shrink-0">
          <div className="flex items-center gap-3">
            <button type="button" onClick={onBack}
              className="w-9 h-9 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center text-white text-xl font-extrabold hover:bg-white/20 transition-colors"
              aria-label="Back">
              ←
            </button>
            <div>
              <h2 className="text-3xl font-extrabold uppercase tracking-wide">Project Details</h2>
              <p className="mt-1 text-[12px] uppercase tracking-[0.2em] text-white/70 font-semibold">
                Workflow Management Module
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-white/60 hover:text-white text-3xl leading-none" aria-label="Close">
            ×
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">

          {/* ── Project Hero Card ── */}
          <div className="rounded-2xl bg-gradient-to-br from-[#0D1635] to-[#0A1229] text-white p-6 border border-[#1c2952]">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-2xl font-extrabold uppercase leading-tight">{selectedProject.name}</h3>
              </div>
              <span className="px-3 py-1 rounded-full text-[11px] font-extrabold uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 flex-shrink-0">
                {selectedProject.status}
              </span>
            </div>
            <div className="mt-5 border-t border-white/10 pt-4 grid grid-cols-2 gap-4">
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-white/40 font-bold mb-1">Timeline</p>
                <p className="text-base font-extrabold flex items-baseline gap-2 flex-nowrap">
                  <span className="whitespace-nowrap">
                    {formatDate(selectedProject.start_date) || 'N/A'} — {formatDate(selectedProject.end_date) || 'N/A'}
                  </span>
                  {getDurationText() && (
                    <span className="text-xs font-bold text-white/70 whitespace-nowrap">
                      {getDurationText()}
                    </span>
                  )}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[10px] uppercase tracking-[0.18em] text-white/40 font-bold mb-1">Talents Deployed</p>
                <p className="text-2xl font-extrabold text-emerald-400">
                  {deployedTalents.length} Ongoing
                </p>
              </div>
            </div>
          </div>

          {/* ── Requisitions ── */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <h4 className="text-[11px] font-extrabold uppercase tracking-[0.22em] text-navy">
                  Requisitions
                </h4>
              </div>
              <button type="button" onClick={() => {
                setRequisitionForm({ role: '', roleId: null, quantity: 1, status: 'ongoing', openDate: '', fillDate: '', qualifiedCandidates: 0 });
                setShowAddRequisitionDrawer(true);
              }}
                className="flex items-center gap-1 text-red-600 text-[11px] font-extrabold uppercase tracking-[0.15em] hover:text-red-700 transition-colors">
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                  <path d="M6 1v10M1 6h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
                Add Requisition
              </button>
            </div>

            {requisitions.length > 0 ? (
              <div className="space-y-3">
                {requisitions.map((req, rIdx) => {
                  // Only show consultants that should be considered deployed
                  const contractors = (req.contractors || []).filter((c) => isDeployedConsultant(c.status));
                  return (
                    <div key={rIdx} className="border border-slate-100 rounded-2xl overflow-hidden">
                      <div className="flex items-start justify-between gap-3 px-4 pt-4 pb-3">
                        <div className="flex items-start gap-3 flex-1 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-red-50 flex items-center justify-center flex-shrink-0 mt-0.5">
                            <RoleIcon />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-extrabold text-navy uppercase leading-tight flex items-center gap-2">
                              {req.role}
                              {req.seniority && (
                                <span className="text-[10px] font-extrabold uppercase tracking-wide text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">{req.seniority}</span>
                              )}
                            </p>
                            <p className="text-[11px] font-bold text-slate-400 mt-0.5 uppercase tracking-wide">
                              QTY: {req.quantity} &nbsp;·&nbsp; QUALIFIED: {req.qualifiedCandidates ?? 0}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <button type="button" title="Edit requisition"
                            onClick={() => { setEditingRequisition(req); setShowEditRequisitionModal(true); }}
                            className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-300 hover:text-navy hover:bg-slate-50 transition-colors">
                            <EditIcon />
                          </button>
                          <button type="button" title="Delete requisition"
                            onClick={() => handleDeleteRequisition(req)}
                            className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-300 hover:text-red-500 hover:bg-red-50 transition-colors">
                            <TrashIcon />
                          </button>
                        </div>
                      </div>

                      <div className="border-t border-slate-50 px-4 py-3">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-navy">
                              Assigned Consultants
                            </span>
                          </div>
                          <button type="button" onClick={() => handleAssignContractor(req)}
                            className="flex items-center gap-1 text-teal-600 text-[11px] font-extrabold uppercase tracking-[0.15em] hover:text-teal-700 transition-colors">
                            <ContractorIcon />
                            Assign
                          </button>
                        </div>

                        {contractors.length > 0 ? (
                          <div className="space-y-1.5">
                            {contractors.map((c, cIdx) => {
                              const name     = c.talentName ?? c.talent_name ?? '—';
                              const billRate = c.billRate   ?? c.bill_rate   ?? 0;
                              const duration = c.duration   ?? c.duration_months ?? 0;
                              return (
                                <div key={cIdx} className="flex items-center justify-between bg-slate-50 rounded-xl px-3 py-2.5">
                                  <div>
                                    <p className="text-sm font-bold text-navy flex items-center gap-2">
                                      {name}
                                      {(() => {
                                        const s = (c.status ?? '').toLowerCase();
                                        const cls =
                                          s === 'terminated' ? 'bg-red-100 text-red-600' :
                                          s === 'ended'      ? 'bg-amber-100 text-amber-600' :
                                                               'bg-teal-100 text-teal-700';
                                        return (
                                          <span className={`text-[10px] font-extrabold uppercase tracking-wide px-2 py-0.5 rounded-full ${cls}`}>
                                            {s || 'active'}
                                          </span>
                                        );
                                      })()}
                                    </p>
                                    <p className="text-[11px] font-semibold text-slate-400 mt-0.5">
                                      ₱{billRate}/MO &nbsp;·&nbsp; {duration}MO
                                    </p>
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <button type="button" title="Edit contractor"
                                      onClick={() => handleEditContractor(c)}
                                      className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-300 hover:text-navy hover:bg-white transition-colors">
                                      <EditIcon />
                                    </button>
                                    <button type="button" title="Remove contractor"
                                      onClick={() => handleDeleteContractor(req, c)}
                                      className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-300 hover:text-red-500 hover:bg-red-50 transition-colors">
                                      <TrashIcon />
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <p className="text-[11px] text-slate-300 font-semibold italic py-1">
                            No consultants assigned yet.
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-200 py-8 flex flex-col items-center justify-center gap-2">
                <p className="text-[#9AAECC] text-xs font-extrabold uppercase tracking-[0.2em]">
                  No Requisitions Yet
                </p>
              </div>
            )}
          </section>

          {/* ── Deployed Talents ── */}
          <section>
            <div className="flex items-center gap-2 mb-3">
              <h4 className="text-[11px] font-extrabold uppercase tracking-[0.22em] text-navy">
                Deployed Talents ({deployedTalents.length})
              </h4>
            </div>
            {deployedTalents.length > 0 ? (
              <div className="border border-slate-100 rounded-2xl px-4 py-3 flex flex-wrap gap-2">
                {deployedTalents.map((name, i) => (
                  <span key={i} className="px-3 py-1 rounded-lg bg-slate-50 border border-slate-100 text-xs font-extrabold uppercase tracking-wide text-navy">
                    {name}
                  </span>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-slate-100 h-14 flex items-center justify-center text-[#9AAECC] text-xs font-extrabold uppercase tracking-[0.15em]">
                No talents deployed yet
              </div>
            )}
          </section>

          {/* ── Delete Project ── */}
          <div className="pt-4 border-t border-slate-100">
            <button type="button" onClick={handleDeleteProject}
              className="w-full h-12 rounded-2xl bg-red-50 hover:bg-red-100 text-red-500 text-sm font-extrabold uppercase tracking-[0.15em] transition-colors flex items-center justify-center gap-2">
              <DeleteProjectIcon />
              Delete Project
            </button>
          </div>
        </div>
      </aside>

      {/* ── Add Requisition Drawer ── */}
      <AddRequisitionDrawer
        show={showAddRequisitionDrawer}
        requisitionForm={requisitionForm}
        setRequisitionForm={setRequisitionForm}
        existingRequisitions={selectedProject.requisitions || []}
        onAdd={async (formData) => {
          try {
            const newRequisition = await onAddRequisition(formData);
            if (newRequisition) {
              setSelectedProject((prev) => ({
                ...prev,
                requisitions: [...(prev.requisitions || []), newRequisition],
              }));
            }
          } catch (err) {
            console.error('Failed to add requisition:', err);
          } finally {
            setShowAddRequisitionDrawer(false);
            if (onSuccess) onSuccess('Requisition successfully added.');
          }
        }}
        onCancel={() => setShowAddRequisitionDrawer(false)}
      />

      {/* ── Assign Contractor Drawer ── */}
      <AssignContractorDrawer
        show={showAssignDrawer}
        requisition={assignTarget}
        onAssign={handleAssignSubmit}
        onCancel={() => { setShowAssignDrawer(false); setAssignTarget(null); }}
        onClose={onClose}
      />

      {/* ── Edit Contractor Drawer ── */}
      <EditContractorDrawer
        show={showEditContractorDrawer}
        contractor={editingContractor}
        onSave={handleSaveContractor}
        onCancel={() => { setShowEditContractorDrawer(false); setEditingContractor(null); }}
        onClose={onClose}
      />

      {/* ── Confirm Delete Dialog ── */}
      {confirm && (
        <ConfirmDialog
          message={confirm.message}
          detail={confirm.detail}
          onConfirm={confirm.onConfirm}
          onCancel={closeConfirm}
        />
      )}
    </>
  );
}
