import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import HeatMapChart from "../components/content/charts/HeatMapChart";
import AccountsPerformance from "../components/content/charts/accountsperformance";
import { TrendingUp, TrendingDown, DollarSign, Users, Target, TrendingUpDown, Info } from "lucide-react";
import { useAccountMetrics } from '../hooks/useAccountMetrics';
import { calculateAggregatedMetrics, calculateTrends } from '../utils/metricsCalculations';
import { fetchChartData, fetchRoleChartData } from '../utils/chartDataHelpers';
import api from '../utils/apiHelper';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, AreaChart, Area, Rectangle,
} from 'recharts';

const ANIM_CSS = `
  @keyframes fadeSlideUp {
    from { opacity: 0; transform: translateY(22px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
  @keyframes scaleIn { from { opacity: 0; transform: scale(0.93); } to { opacity: 1; transform: scale(1); } }
  @keyframes slideInRight { from { opacity: 0; transform: translateX(18px); } to { opacity: 1; transform: translateX(0); } }
  @keyframes rowIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
  @keyframes drawerSlideIn { from { transform: translateX(100%); } to { transform: translateX(0); } }
  @keyframes backdropIn { from { opacity: 0; } to { opacity: 1; } }
  @keyframes fillBar { from { transform: scaleX(0); } to { transform: scaleX(1); } }
  @keyframes growBar { from { transform: scaleY(0); } to { transform: scaleY(1); } }
  .anim-fade-up     { animation: fadeSlideUp  0.52s cubic-bezier(.22,.68,0,1.2) both; }
  .anim-fade-in     { animation: fadeIn       0.45s ease both; }
  .anim-scale-in    { animation: scaleIn      0.48s cubic-bezier(.22,.68,0,1.2) both; }
  .anim-slide-right { animation: slideInRight 0.42s cubic-bezier(.22,.68,0,1.2) both; }
  .anim-fill-bar    { transform-origin: left; animation: fillBar 0.8s ease-out forwards; }
  .anim-grow-bar    { transform-box: fill-box; transform-origin: bottom; animation: growBar 0.7s cubic-bezier(.22,.68,0,1.2) both; }
  .drawer-enter     { animation: drawerSlideIn 0.32s cubic-bezier(.22,.68,0,1.2) both; }
  .backdrop-enter   { animation: backdropIn 0.25s ease both; }
  .delay-0   { animation-delay:   0ms; }
  .delay-60  { animation-delay:  60ms; }
  .delay-120 { animation-delay: 120ms; }
  .delay-180 { animation-delay: 180ms; }
  .delay-240 { animation-delay: 240ms; }
  .delay-300 { animation-delay: 300ms; }
  .delay-380 { animation-delay: 380ms; }
  .delay-460 { animation-delay: 460ms; }
`;

function injectAnimations() {
  if (typeof document === 'undefined') return;
  let s = document.getElementById('company-anims');
  if (!s) { s = document.createElement('style'); s.id = 'company-anims'; document.head.appendChild(s); }
  s.textContent = ANIM_CSS;
}

function useInView(threshold = 0.12) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { setVisible(true); obs.disconnect(); } },
      { threshold }
    );
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, [threshold]);
  return [ref, visible];
}

function useOverlayBehavior(onClose) {
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    // Also lock any scrollable parent containers
    const main = document.querySelector('main') || document.getElementById('root');
    if (main) main.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
      if (main) main.style.overflow = '';
    };
  }, []);
  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);
}

/* ─── Project Detail Drawer ─────────────────────────────────────────────────── */
function ProjectDetailDrawer({ project, onClose, onBack }) {
  useOverlayBehavior(onClose);
  const [talents, setTalents] = useState([]);
  const [loadingTalents, setLoadingTalents] = useState(true);

  useEffect(() => {
    const fetchTalents = async () => {
      try {
        setLoadingTalents(true);
        const reqRes = await api.get(`/projects/${project.id}/requisitions`);
        const requisitions = reqRes.data.requisitions || [];
        const allConsultants = await Promise.all(
          requisitions.map(req =>
            api.get(`/requisitions/${req.requisition_id}/consultants`)
              .then(res => (res.data.consultants || [])
                .filter(c => c.talent_name)
                .map(c => ({
                  ...c,
                  role_display: `${c.role_name}${c.seniority ? ` (${c.seniority})` : ''}`,
                })))
              .catch(() => [])
          )
        );
        setTalents(allConsultants.flat());
      } catch (e) {
        console.error('Failed to fetch talents', e);
      } finally {
        setLoadingTalents(false);
      }
    };
    fetchTalents();
  }, [project.id]);

  return (
    <div className="fixed inset-0 z-[10000] flex">
      <div className="backdrop-enter absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="drawer-enter absolute right-0 top-0 h-full w-full max-w-[640px] bg-white shadow-2xl flex flex-col">

        {/* Header */}
        <div className="bg-gradient-to-r from-[#13123F] to-[#0D1046] px-6 py-5 flex items-center justify-between gap-4 flex-shrink-0">
          <div className="flex items-center gap-3">
            <button type="button" onClick={onBack}
  className="w-9 h-9 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center text-white text-xl font-extrabold hover:bg-white/20 transition-colors"
  aria-label="Back">
  ←
</button>
            <div>
              <h2 className="text-3xl font-extrabold text-white uppercase tracking-wide">Project Details</h2>
              <p className="text-xs text-white/80 font-semibold mt-1 uppercase tracking-[0.2em]">Workflow Management Module</p>
            </div>
          </div>
          <button onClick={onClose}
            className="text-white/70 hover:text-white text-3xl leading-none flex-shrink-0">
            ×
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Project summary card */}
          <div className="rounded-2xl bg-gradient-to-br from-[#0D1635] to-[#0A1229] text-white p-6 border border-[#1c2952]">
  <div className="flex items-start justify-between">
    <h3 className="text-2xl font-extrabold uppercase leading-tight">{project.name}</h3>
    <span className={`px-3 py-1 rounded-full text-[11px] font-extrabold uppercase flex-shrink-0 ml-3 ${
      project.rawStatus === 'completed' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30' :
      project.rawStatus === 'ongoing'   ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30' :
      project.rawStatus === 'on_hold'   ? 'bg-amber-400/20  text-amber-300  border border-amber-400/30'    :
      project.rawStatus === 'cancelled' ? 'bg-red-500/20    text-red-300    border border-red-400/30'      :
                                          'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
    }`}>{project.rawStatus || (project.status === 'active' ? 'Active' : 'Finished')}</span>
  </div>
  <div className="mt-5 border-t border-white/10 pt-4 grid grid-cols-2 gap-4">
    <div>
      <p className="text-[10px] uppercase tracking-[0.18em] text-white/40 font-bold mb-1">Timeline</p>
      <p className="text-base font-extrabold flex items-baseline gap-2 flex-nowrap">
        <span className="whitespace-nowrap">{project.start_date || 'N/A'} — {project.end_date || 'N/A'}</span>
        {project.start_date && project.end_date && (() => {
          const diffMonths = Math.ceil(Math.abs(new Date(project.end_date) - new Date(project.start_date)) / (1000*60*60*24*30));
          if (!diffMonths) return null;
          const y = Math.floor(diffMonths/12), m = diffMonths%12;
          const txt = y > 0 ? `(${y} year${y>1?'s':''})${m>0?`, ${m} months`:''}` : `(${diffMonths} months)`;
          return <span className="text-xs font-bold text-white/70 whitespace-nowrap">{txt}</span>;
        })()}
      </p>
    </div>
    <div className="text-right">
      <p className="text-[10px] uppercase tracking-[0.18em] text-white/40 font-bold mb-1">Talents Deployed</p>
      <p className="text-2xl font-extrabold text-emerald-400">{project.talents_deployed ?? 0} Active</p>
    </div>
  </div>
</div>

          {/* Talents list */}
          <div>
            <div className="flex items-center gap-2 mb-3">
  <h4 className="text-[11px] font-extrabold uppercase tracking-[0.22em] text-navy">Assigned Talents</h4>
  {!loadingTalents && (
    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary ml-auto">
      {talents.length}
    </span>
  )}
</div>
            {loadingTalents ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" />
              </div>
            ) : talents.length === 0 ? (
              <div className="text-center py-8 text-slate-300 text-sm">No talents assigned</div>
            ) : (
              <div className="space-y-2">
                {talents.map((talent, idx) => (
                  <div key={idx} className="bg-white rounded-xl border border-slate-100 px-4 py-3 shadow-sm flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <span className="text-sm font-black text-primary">
                        {(talent.talent_name || '?').charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-black text-navy uppercase tracking-tight truncate">{talent.talent_name || '—'}</p>
                      <p className="text-[10px] text-slate-400 mt-0.5 uppercase tracking-wide">{talent.role_display}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}

/* ─── Account Detail Drawer ─────────────────────────────────────────────────── */
function AccountDrawer({ account, onClose }) {
  useOverlayBehavior(onClose);
  const [selectedProject, setSelectedProject] = useState(null);

  const isActive   = (account.status || '').toLowerCase() === 'active';
  const openView   = account._openView;

  const existingProjects = account.projects?.filter(p => p.status === 'active')   || [];
  const finishedProjects = account.projects?.filter(p => p.status === 'finished') || [];

  const showExisting = openView !== 'finished';
  const showFinished = openView !== 'existing';

  const visibleProjects = [
    ...(showExisting ? existingProjects : []),
    ...(showFinished ? finishedProjects : []),
  ];

  if (selectedProject) {
    return (
      <ProjectDetailDrawer
        project={selectedProject}
        onClose={onClose}
        onBack={() => setSelectedProject(null)}
      />
    );
  }

  return (
    <div className="fixed inset-0 z-[9999] flex">
      <div className="backdrop-enter absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="drawer-enter absolute right-0 top-0 h-full w-full max-w-[640px] bg-white shadow-2xl flex flex-col">

        {/* Header */}
        <div className="bg-gradient-to-r from-[#13123F] to-[#0D1046] px-6 py-5 flex items-start justify-between flex-shrink-0">
          <div>
            <h2 className="text-3xl font-extrabold text-white uppercase tracking-wide">{account.account_name}</h2>
            <p className="text-xs uppercase tracking-[0.2em] text-white/80 font-semibold mt-1">Account Profile</p>
          </div>
          <button onClick={onClose}
            className="text-white/70 hover:text-white text-3xl leading-none"
            aria-label="Close drawer">×</button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">

          {/* Info pills */}
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'Industry', value: account.industry || '—' },
              { label: 'Country',  value: account.country  || '—' },
            ].map(({ label, value }) => (
              <div key={label} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                <p className="text-[11px] uppercase tracking-[0.2em] text-gray-500 font-bold">{label}</p>
                <p className="text-base font-extrabold mt-1 uppercase text-navy truncate">{value}</p>
              </div>
            ))}
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
              <p className="text-[11px] uppercase tracking-[0.2em] text-gray-500 font-bold">Status</p>
              <p className={`text-base font-extrabold mt-1 uppercase ${isActive ? 'text-emerald-600' : 'text-slate-400'}`}>
                {account.status}
              </p>
            </div>
          </div>

          {/* Client POC */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-extrabold uppercase tracking-[0.2em] text-[#0D1046]">Client Point of Contact</p>
              <div className="flex items-center gap-2">
                {account.contacts?.length > 0 && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                    {account.contacts.length}
                  </span>
                )}
              </div>
            </div>
            <div className="space-y-2">
              {account.contacts?.length > 0 ? (
                account.contacts.map((contact, idx) => (
                  <div key={idx} className="bg-white rounded-xl border border-slate-100 px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center flex-shrink-0">
  <span className="text-base font-extrabold text-navy">
                          {(contact.name || '?').charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-extrabold text-navy leading-tight">{contact.name}</p>
                        <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400 mt-0.5">{contact.role}</p>
                      </div>
                      <p className="text-xs font-semibold text-navy flex-shrink-0">{contact.email}</p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="bg-white rounded-xl border border-slate-100 px-4 py-3">
                  <p className="text-xs text-slate-300">—</p>
                </div>
              )}
            </div>
          </div>

          {/* Account Manager */}
          <div>
            <div className="flex items-center mb-3">
              <p className="text-sm font-extrabold uppercase tracking-[0.2em] text-[#0D1046]"> Account Manager</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-100 px-4 py-3">
              {account.account_manager ? (
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full bg-slate-100 flex items-center justify-center flex-shrink-0">
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5.121 17.804A9 9 0 1118.88 17.8M15 11a3 3 0 11-6 0 3 3 0 016 0z"/>
                    </svg>
                  </div>
                  <p className="text-xl font-extrabold text-navy">{account.account_manager.name}</p>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full bg-slate-100 flex items-center justify-center flex-shrink-0">
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5.121 17.804A9 9 0 1118.88 17.8M15 11a3 3 0 11-6 0 3 3 0 016 0z"/>
                    </svg>
                  </div>
                  <p className="text-base font-bold text-slate-400 italic">No manager assigned</p>
                </div>
              )}
            </div>
          </div>

          {/* Stats strip */}
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'Total Revenue', value: `$${((account.total_revenue || 0) / 1000).toFixed(0)}K` },
              { label: 'Margin %',      value: `${(account.margin_percentage || 0).toFixed(1)}%`       },
              { label: 'Placements',    value: account.active_placement_count ?? 0                     },
            ].map(({ label, value }) => (
              <div key={label} className="bg-slate-50 rounded-xl px-4 py-3 border border-slate-100 text-center">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">{label}</p>
                <p className="text-base font-black text-navy">{value}</p>
              </div>
            ))}
          </div>

          {/* Existing Projects */}
          {showExisting && existingProjects.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-extrabold uppercase tracking-[0.2em] text-[#0D1046]">Existing Projects</h3>
                <button type="button" className="text-red-600 text-sm font-extrabold uppercase tracking-wide" onClick={() => {}}>
                  + Add Project
                </button>
              </div>
              <div className="space-y-3">
                {existingProjects.map((project, idx) => {
                  const statusLabel =
                    project.rawStatus === 'on_hold'   ? 'on hold'   :
                    project.rawStatus === 'ongoing'   ? 'ongoing'   :
                    project.rawStatus === 'completed' ? 'completed' :
                    project.rawStatus === 'cancelled' ? 'cancelled' :
                    (project.rawStatus || '');
                  return (
                    <div key={`${project.id}-${idx}`}
                      className="w-full rounded-xl border border-slate-100 hover:border-red-300 p-4 flex items-center justify-between transition-colors group">
                      <button type="button" onClick={() => setSelectedProject(project)}
                        className="flex-1 flex items-center justify-between text-left min-w-0">
                        <div className="min-w-0">
                          <p className="text-xl font-extrabold text-navy uppercase">{project.name}</p>
                          <p className="text-sm font-bold uppercase tracking-wide text-slate-400">
                            {project.talents_deployed ?? 0} Talents Deployed
                          </p>
                        </div>
                        <div className="flex items-center gap-3 ml-3">
                          <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
                            statusLabel === 'ongoing'   ? 'bg-emerald-100 text-emerald-700' :
                            statusLabel === 'on hold'   ? 'bg-amber-100 text-amber-700'    :
                            statusLabel === 'cancelled' ? 'bg-red-100 text-red-600'        :
                            statusLabel === 'completed' ? 'bg-blue-100 text-blue-700'      :
                                                          'bg-slate-100 text-slate-500'
                          }`}>{statusLabel}</span>
                          <span className="text-slate-300 group-hover:text-red-500 text-xl leading-none">›</span>
                        </div>
                      </button>
                      <button type="button" title="Edit project"
                        className="ml-3 w-8 h-8 flex-shrink-0 rounded-lg flex items-center justify-center text-slate-300 hover:text-navy hover:bg-slate-50 transition-colors"
                        onClick={(e) => e.stopPropagation()}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
                          <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
                        </svg>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Finished Projects */}
          {showFinished && finishedProjects.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-extrabold uppercase tracking-[0.2em] text-[#0D1046]">Finished Projects</h3>
                <div />
              </div>
              <div className="space-y-3">
                {finishedProjects.map((project, idx) => {
                  const statusLabel =
                    project.rawStatus === 'on_hold'   ? 'on hold'   :
                    project.rawStatus === 'ongoing'   ? 'ongoing'   :
                    project.rawStatus === 'completed' ? 'completed' :
                    project.rawStatus === 'cancelled' ? 'cancelled' :
                    (project.rawStatus || '');
                  return (
                    <div key={`${project.id}-${idx}`}
                      className="w-full rounded-xl border border-slate-100 hover:border-red-300 p-4 flex items-center justify-between transition-colors group">
                      <button type="button" onClick={() => setSelectedProject(project)}
                        className="flex-1 flex items-center justify-between text-left min-w-0">
                        <div className="min-w-0">
                          <p className="text-xl font-extrabold text-navy uppercase">{project.name}</p>
                          <p className="text-sm font-bold uppercase tracking-wide text-slate-400">
                            {project.talents_deployed ?? 0} Talents Deployed
                          </p>
                        </div>
                        <div className="flex items-center gap-3 ml-3">
                          <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
                            statusLabel === 'ongoing'   ? 'bg-emerald-100 text-emerald-700' :
                            statusLabel === 'on hold'   ? 'bg-amber-100 text-amber-700'    :
                            statusLabel === 'cancelled' ? 'bg-red-100 text-red-600'        :
                            statusLabel === 'completed' ? 'bg-blue-100 text-blue-700'      :
                                                          'bg-slate-100 text-slate-500'
                          }`}>{statusLabel}</span>
                          <span className="text-slate-300 group-hover:text-red-500 text-xl leading-none">›</span>
                        </div>
                      </button>
                      <button type="button" title="Edit project"
                        className="ml-3 w-8 h-8 flex-shrink-0 rounded-lg flex items-center justify-center text-slate-300 hover:text-navy hover:bg-slate-50 transition-colors"
                        onClick={(e) => e.stopPropagation()}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
                          <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
                        </svg>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {visibleProjects.length === 0 && (
            <div className="text-center py-8 text-slate-300 text-sm">No projects found</div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ─── Project Timeline Modal ─────────────────────────────────────────────────── */
function ProjectTimelineModal({ project, accountName, onClose }) {
  const start   = project.start_date ? new Date(project.start_date) : null;
  const end     = project.end_date   ? new Date(project.end_date)   : null;
  const today   = new Date();

  const fmtDate = (d) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  let progress     = null;
  let daysElapsed  = null;
  let daysLeft     = null;
  let isOverdue    = false;

  if (start && end) {
    const total   = end - start;
    const elapsed = today - start;
    progress      = Math.min(100, Math.max(0, Math.round((elapsed / total) * 100)));
    daysElapsed   = Math.max(0, Math.round((today - start) / 86400000));
    daysLeft      = Math.round((end - today) / 86400000);
    isOverdue     = daysLeft < 0;
  } else if (start) {
    daysElapsed = Math.max(0, Math.round((today - start) / 86400000));
  }

  const barColor = progress >= 100
    ? 'from-emerald-500 to-emerald-400'
    : 'from-blue-600 to-blue-400';

  const pctColor = progress >= 100 ? 'text-emerald-500' : 'text-blue-600';

  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg mx-4 overflow-hidden">

        {/* Header */}
        <div className="bg-[#13123F] px-7 py-6">
          <button onClick={onClose} className="absolute top-4 right-4 text-white/60 hover:text-white transition-colors cursor-pointer">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
          <h2 className="text-xl font-black text-white tracking-tight">{project.name}</h2>
          <p className="text-white/50 text-xs font-semibold uppercase tracking-widest mt-1">{accountName}</p>
        </div>

        {/* Body */}
        <div className="px-7 py-6">
          {!start ? (
            <p className="text-sm text-gray-400 text-center py-6">No start date recorded.</p>
          ) : !end ? (
            /* ── No end date ── */
            <div className="space-y-4">
              <div>
                <p className="text-xs text-gray-400 font-semibold uppercase tracking-wider mb-1">Started</p>
                <p className="text-lg font-bold text-gray-900">{fmtDate(start)}</p>
                <p className="text-sm text-gray-500 mt-0.5">{daysElapsed} day{daysElapsed !== 1 ? 's' : ''} elapsed</p>
              </div>

              {/* Pulsing indeterminate bar */}
              <div>
                <div className="relative h-4 bg-gray-100 rounded-full overflow-hidden">
                  <div className="h-full w-3/5 bg-gradient-to-r from-blue-400 to-blue-200 rounded-full animate-pulse" />
                </div>
                <p className="text-[10px] text-gray-400 mt-1">Duration unknown</p>
              </div>

              <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
                <svg className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                </svg>
                <p className="text-amber-700 text-xs font-semibold">
                  No end date has been set for this project. Visit the Accounts page to add a deadline.
                </p>
              </div>
            </div>
          ) : (
            /* ── Has start + end ── */
            <div className="space-y-5">
              {/* Percentage */}
              <div className="flex items-end justify-between">
                <div>
                  <p className="text-xs text-gray-400 font-semibold uppercase tracking-wider">Completion</p>
                  <p className={`text-5xl font-black mt-0.5 ${pctColor}`}>{progress}%</p>
                </div>
                <div className="text-right text-sm">
                  {progress >= 100 ? (
                    <span className="text-emerald-500 font-bold text-xs uppercase tracking-wide">Completed</span>
                  ) : (
                    <span className="text-gray-400 text-xs">{daysLeft} day{daysLeft !== 1 ? 's' : ''} remaining</span>
                  )}
                </div>
              </div>

              {/* Timeline bar */}
              <div>
                <div className="relative h-5 bg-gray-100 rounded-full overflow-visible mb-1">
                  {/* Filled track */}
                  <div
                    className={`absolute inset-y-0 left-0 rounded-full bg-gradient-to-r ${barColor} transition-all`}
                    style={{ width: `${progress}%` }}
                  />
                  {/* Today dot — only when in progress */}
                  {progress > 2 && progress < 100 && (
                    <div
                      className="absolute top-1/2 -translate-y-1/2 w-5 h-5 bg-white border-[3px] border-blue-600 rounded-full shadow-md z-10"
                      style={{ left: `calc(${progress}% - 10px)` }}
                    />
                  )}
                </div>

                {/* Today label pinned below the dot */}
                {progress > 2 && progress < 100 && (
                  <div className="relative h-4">
                    <span
                      className="absolute text-[10px] font-bold text-blue-600 -translate-x-1/2"
                      style={{ left: `${progress}%` }}
                    >
                      Today
                    </span>
                  </div>
                )}

                {/* Start / End date labels */}
                <div className="flex justify-between text-xs text-gray-400 mt-2">
                  <div>
                    <p className="font-semibold text-gray-600">Start</p>
                    <p>{fmtDate(start)}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-gray-600">End</p>
                    <p>{fmtDate(end)}</p>
                  </div>
                </div>
              </div>

              {/* Stat pills */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-gray-50 rounded-xl px-4 py-3">
                  <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Days Elapsed</p>
                  <p className="text-2xl font-black text-gray-900 mt-0.5">{daysElapsed}</p>
                </div>
                {!isOverdue && (
                  <div className="bg-gray-50 rounded-xl px-4 py-3">
                    <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Days Remaining</p>
                    <p className="text-2xl font-black text-gray-900 mt-0.5">{daysLeft}</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-7 pb-6 flex justify-end">
          <button onClick={onClose}
            className="px-6 py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors shadow-sm cursor-pointer">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Projects Modal ─────────────────────────────────────────────────────────── */
function formatDuration(start, end) {
  if (!start) return null;
  const from = new Date(start);
  const to   = end ? new Date(end) : new Date();
  const months = (to.getFullYear() - from.getFullYear()) * 12 + (to.getMonth() - from.getMonth());
  if (months < 12) return `${months} month${months !== 1 ? 's' : ''}`;
  const years = (months / 12).toFixed(1).replace(/\.0$/, '');
  return `${years} year${parseFloat(years) !== 1 ? 's' : ''}`;
}

function ProjectsModal({ accountName, view, projects, onClose }) {
  const [selectedProject, setSelectedProject] = useState(null);
  const title    = view === 'existing' ? 'Existing Projects' : 'Finished Projects';
  const dotColor = view === 'existing' ? 'bg-blue-500' : 'bg-emerald-500';

  return (
    <>
      {selectedProject && (
        <ProjectTimelineModal
          project={selectedProject}
          accountName={accountName}
          onClose={() => setSelectedProject(null)}
        />
      )}

      <div className="fixed inset-0 z-[200] flex items-center justify-center">
        <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
        <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 overflow-hidden">
          {/* Header */}
          <div className="px-7 pt-7 pb-4 flex items-start justify-between">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">{title}</h2>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mt-1">{accountName}</p>
            </div>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors p-1 cursor-pointer">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Divider */}
          <div className="mx-7 border-t border-gray-100" />

          {/* Projects list */}
          <div className="px-7 py-5 space-y-3 max-h-80 overflow-y-auto">
            {projects.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-6">No projects found.</p>
            ) : projects.map((p) => {
              const duration = formatDuration(p.start_date, p.end_date);
              return (
                <button
                  key={p.id}
                  onClick={() => setSelectedProject(p)}
                  className="w-full flex items-start gap-3 bg-gray-50 hover:bg-gray-100 rounded-xl px-4 py-4 text-left transition-colors cursor-pointer group"
                >
                  <span className={`mt-1 w-3 h-3 rounded-full flex-shrink-0 ${dotColor}`} />
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-gray-900 text-sm group-hover:text-blue-600 transition-colors">{p.name}</p>
                    {duration && (
                      <p className="text-xs text-gray-400 mt-0.5 flex items-center gap-1">
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        Duration: {duration}
                      </p>
                    )}
                  </div>
                  <svg className="w-4 h-4 text-gray-300 group-hover:text-blue-400 flex-shrink-0 mt-0.5 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              );
            })}
          </div>

          {/* Divider */}
          <div className="mx-7 border-t border-gray-100" />

          {/* Footer */}
          <div className="px-7 py-5 flex justify-end">
            <button onClick={onClose}
              className="px-6 py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors shadow-sm cursor-pointer">
              Close
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

/* ─── AnalyticsPage ──────────────────────────────────────────────────────────── */
export default function AnalyticsPage() {
  const [selectedPeriod, setSelectedPeriod]   = useState("quarter");
  const [chartData, setChartData]             = useState({ apv: [], tfi: [] });
  const [loadingCharts, setLoadingCharts]     = useState(true);
  const [roleTfi, setRoleTfi]                 = useState({ current: 0, trend: null });
  const [mounted, setMounted]                 = useState(false);
  const [selectedAccount, setSelectedAccount] = useState(null);
  const [projectsModal, setProjectsModal]     = useState(null); // { accountName, view, projects }
  const [users, setUsers]                     = useState([]);
  const mountedAt                             = useRef(Date.now());

  useEffect(() => {
    injectAnimations();
    requestAnimationFrame(() => setMounted(true));
    api.get('/admins').then(res => setUsers(res.data || [])).catch(() => {});
  }, []);

  const { metrics, previousMetrics } = useAccountMetrics(selectedPeriod);
  const currentAggregated  = calculateAggregatedMetrics(metrics?.accounts || []);
  const previousAggregated = calculateAggregatedMetrics(previousMetrics?.accounts || []);
  const trends              = calculateTrends(currentAggregated, previousAggregated);

  useEffect(() => {
    const load = async () => {
      setLoadingCharts(true);
      const today = new Date(); today.setHours(0, 0, 0, 0);
      const fmt = (d) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
      const periodDays = { week: 6, month: 29, quarter: 89, year: 364 }[selectedPeriod];
      const currStart = new Date(today); currStart.setDate(today.getDate() - periodDays);
      const prevEnd   = new Date(currStart); prevEnd.setDate(currStart.getDate() - 1);
      const prevStart = new Date(prevEnd); prevStart.setDate(prevEnd.getDate() - periodDays);

      const [accountData, roleData, currRoles, prevRoles] = await Promise.all([
        fetchChartData(selectedPeriod),
        fetchRoleChartData(selectedPeriod),
        api.get('/roles', { params: { start_date: fmt(currStart), end_date: fmt(today) } }),
        api.get('/roles', { params: { start_date: fmt(prevStart), end_date: fmt(prevEnd) } }),
      ]);
      setChartData({ apv: accountData.apv, tfi: roleData.tfi });

      const avgNonZero = (roles) => {
        const withTfi = (roles || []).filter(r => (r.tfi_score || 0) > 0);
        return withTfi.length > 0 ? withTfi.reduce((s, r) => s + r.tfi_score, 0) / withTfi.length : 0;
      };
      const currAvg = avgNonZero(currRoles.data.roles);
      const prevAvg = avgNonZero(prevRoles.data.roles);
      setRoleTfi({
        current: currAvg.toFixed(2),
        trend: prevAvg > 0
          ? { value: (((currAvg - prevAvg) / prevAvg) * 100).toFixed(1), isPositive: currAvg >= prevAvg }
          : null,
      });
      setLoadingCharts(false);
    };
    load();
  }, [selectedPeriod]);

  const handleAccountSelect = async (account, view) => {
    try {
      const res = await api.get(`/accounts/${account.account_id}/projects`);
      const allProjects = res.data.projects || [];
      const projects = allProjects.map(p => {
        const raw = (p.project_status || '').toLowerCase().trim();
        const normalised = raw === 'on hold' ? 'on_hold' : raw;
        const isExisting = ['ongoing', 'on_hold'].includes(normalised);
        return {
          id:         p.project_id,
          name:       p.project_name,
          status:     isExisting ? 'active' : 'finished',
          start_date: p.start_date || null,
          end_date:   p.end_date   || null,
        };
      });
      const filtered = projects.filter(p => view === 'existing' ? p.status === 'active' : p.status === 'finished');
      setProjectsModal({ accountName: account.account_name, view, projects: filtered });
    } catch (e) {
      console.error('Failed to fetch projects for account', e);
      setProjectsModal({ accountName: account.account_name, view, projects: [] });
    }
  };

  const [heatRef,     heatVisible]     = useInView();
  const [accountsRef, accountsVisible] = useInView();

  const periodLabel = { week:"Last 7 Days", month:"Last 30 Days", quarter:"Last 90 Days", year:"Last 365 Days" }[selectedPeriod];

  const kpis = [
    { title:"Average Profit Margin %",           icon:<Target size={24}/>,        value:`${currentAggregated.avgMarginPercentage}%`, change:trends.marginChange   ?`${trends.marginChange.isPositive   ?'+':''}${trends.marginChange.value}%`  :'N/A', trend:trends.marginChange?.isPositive   ?'up':'down', delay:"delay-60"   },
    { title:"Account Placement Value (APV)",      icon:<DollarSign size={24}/>,    value:`$${currentAggregated.totalAPV}K`,            change:trends.apvChange      ?`${trends.apvChange.isPositive      ?'+':''}${trends.apvChange.value}%`     :'N/A', trend:trends.apvChange?.isPositive      ?'up':'down', delay:"delay-120", tooltip:"How much profit is generated by each account monthly on average." },
    { title:"Role Talent Frequency Index (TFI)", icon:<TrendingUpDown size={24}/>, value:roleTfi.current,                              change:roleTfi.trend         ?`${roleTfi.trend.isPositive         ?'+':''}${roleTfi.trend.value}%`        :'N/A', trend:roleTfi.trend?.isPositive         ?'up':'down', delay:"delay-180", tooltip:"Average hiring frequency across all tracked roles." },
    { title:"Active Accounts",                   icon:<Users size={24}/>,          value:currentAggregated.activeAccountCount,         change:trends.accountsChange ?`${trends.accountsChange.isPositive ?'+':''}${trends.accountsChange.value}%`:'N/A', trend:trends.accountsChange?.isPositive ?'up':'down', delay:"delay-240"  },
  ];

  return (
    <>
      {selectedAccount && (
        <AccountDrawer account={selectedAccount} onClose={() => setSelectedAccount(null)} />
      )}
      {projectsModal && (
        <ProjectsModal
          accountName={projectsModal.accountName}
          view={projectsModal.view}
          projects={projectsModal.projects}
          onClose={() => setProjectsModal(null)}
        />
      )}

      {/* Main content */}
      <div className="bg-slate-50 px-16 py-12 space-y-6">
        {/* Page Header */}
        <div className={`flex items-end justify-between mb-8 ${mounted ? 'anim-fade-in delay-0' : 'opacity-0'}`}>
          <div>
            <h1 className="text-4xl font-black text-navy tracking-tight uppercase">Accounts Dashboard</h1>
            <p className="text-gray-400 font-medium mt-1 uppercase text-xs tracking-widest">
              Real-time actionable insights and performance metrics
            </p>
          </div>
          <div className={`flex gap-2 ${mounted ? 'anim-slide-right delay-120' : 'opacity-0'}`}>
            {["week","month","quarter","year"].map(k => (
              <button key={k} onClick={() => setSelectedPeriod(k)}
                className={`px-4 py-2 text-xs font-bold uppercase tracking-wider rounded transition-all duration-200 ${
                  selectedPeriod === k
                    ? "bg-primary text-white shadow-md shadow-primary/30"
                    : "bg-white text-slate-600 border border-slate-300 hover:border-primary hover:text-primary"
                }`}>{k}</button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
          {kpis.map((kpi, i) => (
            <div key={i} className={`h-full ${mounted ? `anim-fade-up ${kpi.delay}` : 'opacity-0'}`}>
              <KPICard {...kpi} periodKey={selectedPeriod} />
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ChartCard
            accentColor="bg-primary" title="APV Trend" subtitle="Account Placement Value over time"
            animClass={mounted ? 'anim-fade-up delay-300' : 'opacity-0'}
            footer={
              <div className="flex justify-between mt-3">
                <span className="text-xs text-slate-400">{periodLabel}</span>
                <span className={`text-xs font-semibold flex items-center gap-1 ${trends.apvChange?.isPositive ? 'text-green-600' : 'text-primary'}`}>
                  {trends.apvChange?.isPositive ? <TrendingUp size={12}/> : <TrendingDown size={12}/>}
                  {trends.apvChange?.value||'0.0'}%
                </span>
              </div>
            }
          >
            {loadingCharts ? <Spinner color="border-primary"/> : <div className="h-80"><BarGraphChart data={chartData.apv} mountedAt={mountedAt.current}/></div>}
          </ChartCard>

          <ChartCard
            accentColor="bg-navy" title="Role TFI Progress" subtitle="Average Talent Frequency Index across all roles"
            animClass={mounted ? 'anim-fade-up delay-380' : 'opacity-0'}
            footer={
              <div className="flex justify-between mt-3">
                <span className="text-xs text-slate-400">{periodLabel}</span>
                <span className={`text-xs font-semibold flex items-center gap-1 ${trends.tfiChange?.isPositive ? 'text-green-600' : 'text-primary'}`}>
                  {trends.tfiChange?.isPositive ? <TrendingUp size={12}/> : <TrendingDown size={12}/>}
                  {trends.tfiChange?.value||'0.0'}%
                </span>
              </div>
            }
          >
            {loadingCharts ? <Spinner color="border-navy"/> : <div className="h-80"><LineChart data={chartData.tfi} maxValue={1} mountedAt={mountedAt.current}/></div>}
          </ChartCard>
        </div>

        <div ref={heatRef} className={`transition-all duration-700 ease-out ${heatVisible ? 'anim-scale-in delay-0' : 'opacity-0 scale-95'}`}>
          <HeatMapChart />
        </div>

        <div ref={accountsRef} className={`transition-all duration-700 ease-out ${accountsVisible ? 'anim-fade-up delay-0' : 'opacity-0 translate-y-6'}`}>
          <div className="rounded-xl shadow-lg overflow-hidden">
            <AccountsPerformance onAccountSelect={handleAccountSelect} />
          </div>
        </div>
      </div>
    </>
  );
}

/* ── Sub-components ─────────────────────────────────────────────────────────── */

function Spinner({ color }) {
  return (
    <div className="h-80 flex items-center justify-center">
      <div className={`animate-spin rounded-full h-8 w-8 border-b-2 ${color}`} />
    </div>
  );
}

function ChartCard({ accentColor, title, subtitle, children, footer, animClass }) {
  return (
    <div className={`rounded-xl bg-white p-6 shadow-sm border border-slate-200 hover:shadow-md transition-shadow ${animClass}`}>
      <div className="mb-4 flex items-center gap-2">
        <span className={`w-1 h-5 rounded-full ${accentColor} inline-block`} />
        <div>
          <h2 className="text-base font-bold text-navy">{title}</h2>
          <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
        </div>
      </div>
      {children}
      {footer}
    </div>
  );
}

function KPICard({ title, value, change, trend, icon, tooltip, periodKey }) {
  const isPositive = trend === "up";
  const iconRef = useRef(null);
  const [tipPos, setTipPos] = useState(null);

  const showTip = () => {
    if (!iconRef.current) return;
    const r = iconRef.current.getBoundingClientRect();
    setTipPos({ top: r.top, left: r.left + r.width / 2 });
  };
  const hideTip = () => setTipPos(null);

  return (
    <div className="group h-full flex flex-col rounded-xl bg-white p-5 shadow-sm border border-slate-200 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 cursor-default">
      <div className="w-full bg-navy/10 h-2 rounded-full overflow-hidden mb-4 flex-shrink-0">
        <div className="h-full rounded-full bg-gradient-to-r from-primary to-navy anim-fill-bar"
          style={{ animationDelay: '0.3s', animationDuration: `${0.5 + Math.random() * 0.3}s` }} />
      </div>
      <div className="flex items-start justify-between mb-3 flex-shrink-0">
        <div className="p-2 bg-primary/[0.08] rounded-lg group-hover:bg-primary/[0.15] transition-colors">
          <div className="text-primary">{icon}</div>
        </div>
        <div key={periodKey} className={`flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-full anim-scale-in ${isPositive ? "bg-green-50 text-green-700" : "bg-red-50 text-primary"}`}>
          {isPositive ? <TrendingUp size={12}/> : <TrendingDown size={12}/>}
          {change}
        </div>
      </div>
      <div className="flex items-center gap-1.5 mb-1 flex-shrink-0 min-h-[2.5rem]">
        <p className="text-xs text-slate-500 font-medium uppercase tracking-wide leading-snug">{title}</p>
        {tooltip && (
          <div
            ref={iconRef}
            className="flex-shrink-0 cursor-help"
            onMouseEnter={showTip}
            onMouseLeave={hideTip}
          >
            <Info size={13} className="text-slate-400" />
            {tipPos && createPortal(
              <div
                className="pointer-events-none fixed z-[9999] w-52"
                style={{ bottom: `${window.innerHeight - tipPos.top + 8}px`, left: `${tipPos.left - 16}px` }}
              >
                <div className="bg-navy text-white text-xs px-3 py-2 rounded-lg shadow-lg leading-relaxed">
                  {tooltip}
                  <div className="absolute top-full left-4 border-4 border-transparent border-t-navy" />
                </div>
              </div>,
              document.body
            )}
          </div>
        )}
      </div>
      <p key={periodKey} className="text-2xl font-black text-navy anim-fade-up delay-60 mt-auto pt-1">{value}</p>
    </div>
  );
}

const xTickStyle = { fill: '#94a3b8', fontSize: 10, fontWeight: 600 };
const yTickStyle = { fill: '#94a3b8', fontSize: 10 };

function BarGraphChart({ data, mountedAt }) {
  const [hovered, setHovered] = useState(null);
  if (!data?.length) return <div className="h-full flex items-center justify-center text-slate-400">No data available</div>;
  const animBegin = Math.max(0, 850 - (Date.now() - mountedAt));
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: 8 }} onMouseLeave={() => setHovered(null)}>
        <defs>
          <linearGradient id="barGrad" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor="#13123F"/>
            <stop offset="100%" stopColor="#DB0F24"/>
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="#f1f5f9" strokeDasharray="4 4"/>
        <XAxis dataKey="label" tick={xTickStyle} axisLine={false} tickLine={false} dy={6}/>
        <YAxis domain={[0, 100000]} tickFormatter={v => v === 0 ? '' : `$${(v/1000).toFixed(0)}k`} tick={yTickStyle} axisLine={false} tickLine={false} width={36} tickCount={5}/>
        <Tooltip cursor={{ fill: 'rgba(0,0,0,0.04)' }} content={({ active, payload }) => {
          if (!active || !payload?.length) return null;
          return <div className="bg-navy text-white text-xs px-3 py-1.5 rounded-lg shadow-lg font-bold">{payload[0].payload.display}</div>;
        }}/>
        <Bar dataKey="value" radius={[4, 4, 0, 0]}
          onMouseEnter={(_, idx) => setHovered(idx)}
          animationBegin={animBegin} animationDuration={700} animationEasing="ease-out"
          shape={({ x, y, width, height, index }) => (
            <Rectangle x={x} y={y} width={width} height={height} radius={[4, 4, 0, 0]}
              fill="url(#barGrad)"
              opacity={hovered !== null && hovered !== index ? 0.3 : 1}
              style={hovered === index ? { filter: 'brightness(1.15)' } : undefined}
            />
          )}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}

function LineChart({ data, maxValue = 1, mountedAt }) {
  if (!data?.length) return <div className="h-full flex items-center justify-center text-slate-400">No data available</div>;
  const step = data.length > 10 ? Math.ceil(data.length / 10) : 1;
  const animBegin = Math.max(0, 950 - (Date.now() - mountedAt));
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: 8 }}>
        <defs>
          <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#DB0F24" stopOpacity="0.18"/>
            <stop offset="100%" stopColor="#13123F" stopOpacity="0.03"/>
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="#f1f5f9" strokeDasharray="4 4"/>
        <XAxis dataKey="label" tick={xTickStyle} axisLine={false} tickLine={false} interval={step - 1} dy={6}/>
        <YAxis domain={[0, maxValue]} tickFormatter={v => v === 0 ? '' : v.toFixed(2)} tick={yTickStyle} axisLine={false} tickLine={false} width={36} tickCount={5}/>
        <Tooltip content={({ active, payload }) => {
          if (!active || !payload?.length) return null;
          return <div className="bg-primary text-white text-xs px-3 py-1.5 rounded-lg shadow-lg font-bold">{Number(payload[0].value).toFixed(3)}</div>;
        }}/>
        <Area type="monotone" dataKey="value"
          stroke="#DB0F24" strokeWidth={3} fill="url(#areaGrad)"
          dot={{ fill: '#fff', stroke: '#13123F', strokeWidth: 2.5, r: 4 }}
          activeDot={{ fill: '#DB0F24', stroke: '#DB0F24', strokeWidth: 0, r: 6 }}
          animationBegin={animBegin} animationDuration={1200} animationEasing="ease-out"
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}