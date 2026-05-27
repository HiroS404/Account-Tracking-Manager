import React, { useState, useEffect, useMemo, useCallback } from "react";
import ReactDOM from "react-dom";
import api from "../../../utils/apiHelper";

function injectAnimations() {
  if (typeof document === 'undefined' || document.getElementById('company-anims')) return;
  const s = document.createElement('style');
  s.id = 'company-anims';
  s.textContent = `
    @keyframes fadeSlideUp {
      from { opacity: 0; transform: translateY(22px); }
      to   { opacity: 1; transform: translateY(0); }
    }
    @keyframes rowIn {
      from { opacity: 0; transform: translateY(10px); }
      to   { opacity: 1; transform: translateY(0); }
    }
    @keyframes backdropIn { from { opacity: 0; } to { opacity: 1; } }
    .anim-fade-up   { animation: fadeSlideUp 0.52s cubic-bezier(.22,.68,0,1.2) both; }
    .backdrop-enter { animation: backdropIn 0.22s ease both; }
    .modal-enter    { animation: fadeSlideUp 0.3s cubic-bezier(.22,.68,0,1.2) both; }
  `;
  document.head.appendChild(s);
}

const cache = { data: null, timestamp: null, TTL: 60_000 };
function isFresh() { return cache.data && Date.now() - cache.timestamp < cache.TTL; }

const avatarColors = [
  'bg-indigo-500', 'bg-teal-500', 'bg-violet-500',
  'bg-rose-500',   'bg-amber-500', 'bg-cyan-500',
];

// ── Status mapping helpers ────────────────────────────────────────────────────
// DB stores 'on hold' (with a space) — accept both variants defensively
// ongoing + on_hold / on hold  → EXISTING (active)
// cancelled + completed        → FINISHED
const EXISTING_STATUSES = ['ongoing', 'on_hold', 'on hold'];
const FINISHED_STATUSES = ['cancelled', 'completed'];

// Normalise raw DB status so UI badge checks always use underscore form
function normaliseStatus(raw = '') {
  const s = raw.toLowerCase().trim();
  return s === 'on hold' ? 'on_hold' : s;
}

function remapProjectCounts(account) {
  const projects = Array.isArray(account.projects) ? account.projects : [];

  if (projects.length > 0) {
    const existingCount = projects.filter(p =>
      EXISTING_STATUSES.includes((p.project_status || p.status || '').toLowerCase().trim())
    ).length;
    const finishedCount = projects.filter(p =>
      FINISHED_STATUSES.includes((p.project_status || p.status || '').toLowerCase().trim())
    ).length;
    return { existingCount, finishedCount };
  }

  return {
    existingCount: account.existing_project_count ?? 0,
    finishedCount: account.finished_project_count ?? 0,
  };
}

/* ── View POC Modal ─────────────────────────────────────────────────────────── */
function ViewPOCModal({ account, onClose }) {
  const [contactSearch, setContactSearch] = useState('');
  const [contacts, setContacts]           = useState(Array.isArray(account.contacts) ? account.contacts : []);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  useEffect(() => {
    api.get(`/accounts/${account.account_id}/contacts`)
      .then(res => setContacts(res.data.contacts || []))
      .catch(() => {});
  }, [account.account_id]);

  const filtered = contacts.filter((c) =>
    c.name?.toLowerCase().includes(contactSearch.toLowerCase()) ||
    c.email?.toLowerCase().includes(contactSearch.toLowerCase()) ||
    c.role?.toLowerCase().includes(contactSearch.toLowerCase())
  );
  const getInitial = (name) => (name ? name.charAt(0).toUpperCase() : '?');

  return ReactDOM.createPortal(
    <div className="fixed inset-0 flex items-center justify-center" style={{ zIndex: 99999 }}>
      <div
        className="backdrop-enter absolute inset-0 bg-black/50"
        style={{ backdropFilter: 'blur(4px)' }}
        onClick={onClose}
      />
      <div
        className="modal-enter relative bg-white rounded-2xl shadow-2xl w-full mx-4 overflow-hidden flex flex-col"
        style={{ maxWidth: 780, maxHeight: '82vh' }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between gap-4 px-7 py-5 flex-shrink-0"
          style={{ background: '#13123F' }}
        >
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0"
              style={{ background: 'rgba(255,255,255,0.1)' }}>
              <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/>
                <circle cx="9" cy="7" r="4"/>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/>
              </svg>
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-black text-white uppercase tracking-tight truncate">
                {account.account_name}
              </h2>
              <p className="text-xs font-semibold uppercase tracking-widest mt-0.5"
                style={{ color: 'rgba(255,255,255,0.45)' }}>
                Client Points of Contact
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <div className="relative">
              <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 pointer-events-none"
                style={{ color: 'rgba(255,255,255,0.35)' }}
                fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
              </svg>
              <input
                type="text" placeholder="Search contacts..."
                value={contactSearch} onChange={(e) => setContactSearch(e.target.value)}
                className="pl-8 pr-3 py-1.5 text-sm rounded-lg border text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-white/20 w-40"
                style={{ background: 'rgba(255,255,255,0.08)', borderColor: 'rgba(255,255,255,0.15)' }}
              />
            </div>
            <button onClick={onClose} className="ml-1 text-white/60 hover:text-white transition-colors p-1">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/>
              </svg>
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-y-auto flex-1">
          {filtered.length === 0 ? (
            <div className="py-16 text-center text-slate-400 text-sm italic">
              {contactSearch ? 'No contacts match your search.' : 'No contacts found for this account.'}
            </div>
          ) : (
            <table className="w-full text-sm text-left">
              <thead className="sticky top-0 bg-white border-b-2 border-slate-100 z-10">
                <tr>
                  {['Name', 'Position / Title', 'Mobile Number', 'Email Address'].map((h) => (
                    <th key={h} className="py-3 px-5 text-xs font-semibold text-slate-400 uppercase tracking-wider whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((contact, i) => (
                  <tr key={i} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-3">
                        <div className={`w-9 h-9 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0 ${avatarColors[i % avatarColors.length]}`}>
                          {getInitial(contact.name)}
                        </div>
                        <span className="font-bold text-slate-900">{contact.name || '—'}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-5">
                      <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                        {contact.role || '—'}
                      </span>
                    </td>
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-1.5 text-slate-600">
                        <svg className="w-3.5 h-3.5 text-slate-300 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                            d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"/>
                        </svg>
                        <span className="text-sm">
                          {contact.phone ? `${contact.phone_country_code || ''} ${contact.phone}`.trim() : '—'}
                        </span>
                        {contact.phone && contact.phone_type && (
                          <span className="ml-1 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide bg-slate-100 text-slate-400 border border-slate-200">
                            {contact.phone_type}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-1.5 text-slate-600">
                        <svg className="w-3.5 h-3.5 text-slate-300 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                            d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/>
                        </svg>
                        <span className="truncate text-sm">{contact.email || '—'}</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer */}
        <div className="flex-shrink-0 px-7 py-3.5 border-t border-slate-100 bg-slate-50">
          <span className="text-xs text-slate-400">
            {filtered.length} contact{filtered.length !== 1 ? 's' : ''} found
          </span>
        </div>
      </div>
    </div>,
    document.body
  );
}

/* ── Main Component ──────────────────────────────────────────────────────────── */
export default function AccountsPerformance({ onAccountSelect }) {
  const [accounts, setAccounts]       = useState(cache.data || []);
  const [loading, setLoading]         = useState(!cache.data);
  const [error, setError]             = useState(null);
  const [sortConfig, setSortConfig]   = useState({ key: 'account_name', direction: 'asc' });
  const [searchQuery, setSearchQuery] = useState("");
  const [mounted, setMounted]         = useState(false);
  const [pocAccount, setPocAccount]   = useState(null);
  const [projectCounts, setProjectCounts] = useState({});

  useEffect(() => {
    injectAnimations();
    requestAnimationFrame(() => setMounted(true));
  }, []);

  const getPlacementColor = useCallback((count) => {
    if (count >= 50) return "bg-navy";
    if (count >= 30) return "bg-navy/75";
    if (count >= 20) return "bg-navy/55";
    if (count >= 10) return "bg-primary/70";
    if (count >= 5)  return "bg-primary/85";
    return "bg-primary";
  }, []);

  const activeAccounts = useMemo(() =>
    accounts.filter(acc =>
      (acc.status || '').toLowerCase() !== 'archived'
    ),
  [accounts]);

  const filteredAccounts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return activeAccounts;
    return activeAccounts.filter(acc =>
      acc.account_name.toLowerCase().includes(q) ||
      (acc.industry || "").toLowerCase().includes(q)
    );
  }, [activeAccounts, searchQuery]);

  const sortedAccounts = useMemo(() => {
    const sortable = [...filteredAccounts];
    if (sortConfig.key) {
      sortable.sort((a, b) => {
        const av = a[sortConfig.key] ?? 0, bv = b[sortConfig.key] ?? 0;
        if (av < bv) return sortConfig.direction === 'asc' ? -1 :  1;
        if (av > bv) return sortConfig.direction === 'asc' ?  1 : -1;
        return 0;
      });
    }
    return sortable;
  }, [filteredAccounts, sortConfig]);

  const requestSort = (key) =>
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
    }));

  const getSortIndicator = (col) => {
    if (sortConfig.key !== col) return <span className="text-slate-300 ml-1">↕</span>;
    return sortConfig.direction === 'asc'
      ? <span className="text-primary ml-1">↑</span>
      : <span className="text-primary ml-1">↓</span>;
  };

  // ── Fetch accounts list ───────────────────────────────────────────────────
  useEffect(() => {
    let cancelled = false;
    const fetchAccounts = async (background = false) => {
      try {
        if (!background) setLoading(true);
        setError(null);
        const res = await api.get('/accounts');
        const raw = res.data.accounts || [];
        const byId = {};
        raw.forEach(snap => {
          const id = snap.account_id;
          if (!byId[id]) {
            byId[id] = snap;
          } else if (snap.snapshot_date && (!byId[id].snapshot_date || snap.snapshot_date > byId[id].snapshot_date)) {
            byId[id] = snap;
          }
        });
        const latest = Object.values(byId);
        cache.data = latest; cache.timestamp = Date.now();
        if (!cancelled) setAccounts(latest);
      } catch (err) {
        if (!cancelled && !background) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    if (isFresh()) { setAccounts(cache.data); setLoading(false); fetchAccounts(true); }
    else fetchAccounts(false);
    return () => { cancelled = true; };
  }, []);

  // ── Fetch per-account project counts ─────────────────────────────────────
  // Uses normalised status matching — handles 'on hold' (space) from DB
  useEffect(() => {
    if (accounts.length === 0) return;
    let cancelled = false;

    const fetchAllCounts = async () => {
      const results = await Promise.allSettled(
        accounts.map(acc =>
          api.get(`/accounts/${acc.account_id}/projects`)
            .then(res => {
              const projects = res.data.projects || [];
              const existingCount = projects.filter(p =>
                EXISTING_STATUSES.includes((p.project_status || '').toLowerCase().trim())
              ).length;
              const finishedCount = projects.filter(p =>
                FINISHED_STATUSES.includes((p.project_status || '').toLowerCase().trim())
              ).length;
              return { id: acc.account_id, existingCount, finishedCount };
            })
        )
      );

      if (cancelled) return;

      const counts = {};
      results.forEach(r => {
        if (r.status === 'fulfilled') {
          counts[r.value.id] = {
            existingCount: r.value.existingCount,
            finishedCount: r.value.finishedCount,
          };
        }
      });
      setProjectCounts(counts);
    };

    fetchAllCounts();
    return () => { cancelled = true; };
  }, [accounts]);

  if (loading) return (
    <div className="bg-white rounded-xl border border-navy/10 shadow-lg p-12">
      <div className="flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    </div>
  );

  if (error) return (
    <div className="bg-white rounded-xl border border-navy/10 shadow-lg p-12">
      <div className="text-center">
        <p className="font-semibold text-primary">Error loading accounts</p>
        <p className="text-sm mt-1 text-slate-500">{error}</p>
      </div>
    </div>
  );

  const columns = [
    { key: 'account_name',           label: 'Account Name',      center: false              },
    { key: 'status',                  label: 'Status',            center: true               },
    { key: 'existing_project_count',  label: 'Projects',          center: true, noSort: true  },
    { key: 'total_revenue',           label: 'Total Revenue',     center: true               },
    { key: 'margin_percentage',       label: 'Margin %',          center: true               },
    { key: 'primary_contact',         label: 'Client POC',        center: true, noSort: true  },
    { key: 'active_placement_count',  label: 'Active Placements', center: true               },
  ];

  return (
    <>
      {pocAccount && (
        <ViewPOCModal account={pocAccount} onClose={() => setPocAccount(null)} />
      )}

      <div className="bg-white rounded-xl border border-navy/10 shadow-lg flex flex-col" style={{ maxHeight: '600px' }}>

        {/* Header */}
        <div className="p-6 border-b border-slate-200 flex-shrink-0">
          <div className="flex justify-between items-start gap-4">
            <div className="flex items-center gap-3">
              <span className="inline-block w-1 h-6 rounded-full bg-primary flex-shrink-0" />
              <div>
                <h2 className="text-lg font-black text-navy uppercase tracking-tight">
                  Accounts Performance
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Latest snapshot data • {activeAccounts.length} account{activeAccounts.length !== 1 ? 's' : ''}
                  {searchQuery && ` • ${sortedAccounts.length} result${sortedAccounts.length !== 1 ? 's' : ''}`}
                </p>
              </div>
            </div>
            <div className="relative flex-shrink-0">
              <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4 pointer-events-none"
                fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>
              </svg>
              <input
                type="text" placeholder="Search accounts..." value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="pl-9 pr-8 py-2 text-sm border border-slate-200 rounded-lg bg-slate-50 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all w-52"
              />
              {searchQuery && (
                <button onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-primary transition-colors text-xs">
                  ✕
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Scrollable table */}
        <div className="overflow-auto flex-1">
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-200 sticky top-0 z-10">
              <tr>
                {columns.map(({ key, label, noSort, center }) => (
                  <th key={key}
                    onClick={() => !noSort && requestSort(key)}
                    className={`px-6 py-4 text-xs font-bold text-slate-600 uppercase tracking-wider
                      ${center ? 'text-center' : 'text-left'}
                      ${!noSort ? 'cursor-pointer hover:bg-slate-100' : ''}
                      transition-colors select-none`}>
                    <div className={`flex items-center ${center ? 'justify-center' : ''}`}>
                      {label}
                      {!noSort && getSortIndicator(key)}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sortedAccounts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-sm text-slate-400">
                    {searchQuery ? `No accounts match "${searchQuery}"` : 'No accounts found'}
                  </td>
                </tr>
              ) : sortedAccounts.map((account, rowIdx) => {
                const contacts = Array.isArray(account.contacts) ? account.contacts : [];
                const fetched = projectCounts[account.account_id];
                const { existingCount, finishedCount } = fetched
                  ? fetched
                  : remapProjectCounts(account);

                return (
                  <AccountRow
                    key={account.account_id}
                    initial={account.account_name.charAt(0).toUpperCase()}
                    name={account.account_name}
                    category={account.industry || 'GENERAL'}
                    status={account.status || 'active'}
                    existingProjects={existingCount}
                    finishedProjects={finishedCount}
                    revenue={`$${((account.total_revenue || 0) / 1000).toFixed(0)}K`}
                    marginPercent={`${(account.margin_percentage || 0).toFixed(1)}%`}
                    contactCount={contacts.length}
                    placements={account.active_placement_count || 0}
                    placementColor={getPlacementColor(account.active_placement_count || 0)}
                    animDelay={mounted ? Math.min(rowIdx * 30, 300) : 0}
                    mounted={mounted}
                    onExistingClick={() => onAccountSelect?.(account, 'existing')}
                    onFinishedClick={() => onAccountSelect?.(account, 'finished')}
                    onViewPOC={() => setPocAccount(account)}
                  />
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

/* ── Account Row ─────────────────────────────────────────────────────────────── */
function AccountRow({
  initial, name, category, status,
  existingProjects, finishedProjects,
  revenue, marginPercent,
  contactCount, placements, placementColor,
  animDelay, mounted,
  onExistingClick, onFinishedClick, onViewPOC,
}) {
  const MAX_PLACEMENTS = 100;
  const isActive = (status || '').toLowerCase() === 'active';

  return (
    <tr
      className="hover:bg-primary/[0.03] transition-colors duration-150"
      style={mounted ? { animation: `rowIn 0.4s cubic-bezier(.22,.68,0,1.2) ${animDelay}ms both` } : { opacity: 0 }}
    >
      {/* Account Name */}
      <td className="px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center flex-shrink-0">
            <span className="text-sm font-black text-primary">{initial}</span>
          </div>
          <div>
            <div className="text-sm font-semibold text-navy">{name}</div>
            <div className="text-xs text-slate-400 uppercase tracking-wide">{category}</div>
          </div>
        </div>
      </td>

      {/* Status */}
      <td className="px-6 py-4 text-center">
        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wide ${
          isActive ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-400'
        }`}>
          {status}
        </span>
      </td>

      {/* Projects */}
      <td className="px-6 py-4">
        <div className="flex flex-col gap-1 items-center">
          <button onClick={onExistingClick}
            className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border border-slate-200 text-xs font-semibold text-slate-600 bg-white w-fit whitespace-nowrap hover:border-primary hover:text-primary hover:bg-primary/5 active:scale-95 transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-primary/30">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 flex-shrink-0" />
            {existingProjects} EXISTING
          </button>
          <button onClick={onFinishedClick}
            className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border border-slate-200 text-xs font-semibold text-slate-500 bg-white w-fit whitespace-nowrap hover:border-slate-400 hover:text-slate-700 hover:bg-slate-50 active:scale-95 transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-slate-300">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-300 flex-shrink-0" />
            {finishedProjects} FINISHED
          </button>
        </div>
      </td>

      {/* Revenue */}
      <td className="px-6 py-4 text-center">
        <span className="text-sm font-semibold text-slate-800">{revenue}</span>
      </td>

      {/* Margin */}
      <td className="px-6 py-4 text-center">
        <span className="text-sm font-semibold text-slate-600">{marginPercent}</span>
      </td>

      {/* Client POC */}
      <td className="px-6 py-4 text-center">
        {contactCount > 0 ? (
          <button
            onClick={onViewPOC}
            className="border border-gray-300 hover:border-gray-400 text-gray-700 hover:text-gray-900 text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap bg-white"
          >
            View POC
          </button>
        ) : (
          <span className="text-xs text-slate-300">—</span>
        )}
      </td>

      {/* Active Placements */}
      <td className="px-6 py-4">
        <div className="flex items-center justify-center gap-3">
          <div className="flex-1 bg-slate-100 rounded-full h-2 max-w-[120px]">
            <div
              className={`${placementColor} h-2 rounded-full transition-all duration-500`}
              style={{ width: `${Math.min((placements / MAX_PLACEMENTS) * 100, 100)}%` }}
            />
          </div>
          <span className="text-sm font-bold text-navy w-8 text-right">{placements}</span>
        </div>
      </td>
    </tr>
  );
}