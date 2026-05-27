import React, { useEffect, useMemo, useState, useCallback } from 'react';
import Navbar from '../components/content/layout/Navbar';
import { CheckCircle } from 'lucide-react';
import api from '../utils/apiHelper';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  Legend, ResponsiveContainer, PieChart, Pie, Cell,
} from 'recharts';

import CreateRoleModal   from '../components/content/talentModal/Createrolemodal';
import AddTalentModal    from '../components/content/talentModal/Addtalentmodal';
import ViewContactsModal from '../components/content/talentModal/Viewcontactsmodal';
import EditSalaryModal   from '../components/content/talentModal/Editsalarymodal';
import { formatSeniority, formatSalaryRange } from '../utils/talentUtils';

// ── Success Toast ─────────────────────────────────────────────────────────
function SuccessToast({ message, onClose }) {
  useEffect(() => {
    const timer = setTimeout(onClose, 3000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div className="fixed bottom-6 left-6 z-[9999] flex pointer-events-none">
      <div
        className="pointer-events-auto flex items-center gap-3 bg-white border border-emerald-200 shadow-2xl rounded-2xl px-6 py-4 min-w-[280px] max-w-sm"
        style={{ animation: 'successFadeIn 0.3s ease-out forwards' }}
      >
        <div className="flex-shrink-0 w-9 h-9 rounded-full bg-emerald-50 flex items-center justify-center">
          <CheckCircle className="w-5 h-5 text-emerald-500" />
        </div>
        <div className="flex-1">
          <p className="text-sm font-semibold text-gray-900">{message}</p>
        </div>
        <button onClick={onClose} className="flex-shrink-0 text-gray-300 hover:text-gray-500 transition-colors text-lg leading-none ml-1" aria-label="Dismiss">×</button>
      </div>
      <style>{`
        @keyframes successFadeIn {
          from { opacity: 0; transform: translateY(12px) scale(0.97); }
          to   { opacity: 1; transform: translateY(0)   scale(1);    }
        }
      `}</style>
    </div>
  );
}

// ── Availability helpers ───────────────────────────────────────────────────
const getAvailability = (tfi) => {
  if (tfi >= 0.7) return 'high';
  if (tfi >= 0.4) return 'balanced';
  return 'low';
};

const AvailabilityLegend = () => (
  <div className="flex justify-center gap-6 text-sm">
    <div className="flex items-center gap-2">
      <span className="w-3 h-3 rounded-full bg-[#DB0F24]" />
      <span>Low Availability (0.00–0.39)</span>
    </div>
    <div className="flex items-center gap-2">
      <span className="w-3 h-3 rounded-full bg-[#9CA3AF]" />
      <span>Balanced Availability (0.40–0.69)</span>
    </div>
    <div className="flex items-center gap-2">
      <span className="w-3 h-3 rounded-full bg-[#13123F]" />
      <span>High Availability (0.70–1.00)</span>
    </div>
  </div>
);

function AvailabilityPill({ type }) {
  const labelMap = { high: 'High', balanced: 'Balanced', low: 'Low' };
  const colorMap = {
    high:     'bg-blue-100 text-blue-900 border-blue-200',
    balanced: 'bg-gray-100 text-gray-800 border-gray-200',
    low:      'bg-red-100 text-red-900 border-red-200',
  };
  return (
    <span className={`inline-flex min-w-[88px] justify-center px-3 py-1 text-xs font-medium rounded-full border ${colorMap[type]} shadow-sm transition-all duration-200 hover:scale-105`}>
      {labelMap[type]}
    </span>
  );
}

const TwoLineTick = ({ x, y, index, data }) => {
  const entry = data?.[index];
  if (!entry) return null;
  const seniorityLabel = entry.seniority ? formatSeniority(entry.seniority) : '(No Level)';
  return (
    <g transform={`translate(${x},${y + 4})`}>
      <text transform="rotate(-40)" x={0} y={0} textAnchor="end" fill="#374151" fontSize={10} fontWeight={600}>
        {entry.baseRole}
      </text>
      <text transform="rotate(-40) translate(0, 13)" x={0} y={0} textAnchor="end" fill="#9CA3AF" fontSize={9} fontStyle={entry.seniority ? 'normal' : 'italic'}>
        {seniorityLabel}
      </text>
    </g>
  );
};

// ── Main Page ──────────────────────────────────────────────────────────────
export default function TalentsPage() {
  const [sortConfig, setSortConfig]             = useState({ key: null, direction: 'asc' });
  const [searchTerm, setSearchTerm]             = useState('');
  const [roles, setRoles]                       = useState([]);
  const [loading, setLoading]                   = useState(true);
  const [error, setError]                       = useState(null);
  const [dropdownOpen, setDropdownOpen]         = useState(false);
  const [showCreateRole, setShowCreateRole]     = useState(false);
  const [showAddTalent, setShowAddTalent]       = useState(false);
  const [viewContactsRole, setViewContactsRole] = useState(null);
  const [deleteRole, setDeleteRole]             = useState(null);
  const [deleting, setDeleting]                 = useState(false);
  const [editRole, setEditRole]                 = useState(null);
  const [successToast, setSuccessToast]         = useState({ visible: false, message: '' });
  const showSuccess = (message) => setSuccessToast({ visible: true, message });
  const hideSuccess = () => setSuccessToast({ visible: false, message: '' });

  const loadRoles = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res  = await api.get('/roles');
      const data = res.data;
      const mapped = (data.roles || []).map((r) => ({
        id:            r.role_id,
        role:          r.role_name,
        seniority:     r.seniority ?? null,
        tfi:           Number(r.tfi_score ?? 0),
        available:     Math.ceil(Number(r.avg_qualified_candidates ?? 0)),
        days:          Math.ceil(Number(r.avg_time_to_fill ?? 0)),
        snapshot_date: r.snapshot_date ?? null,
        salary_min:    Number(r.salary_range_min ?? 0),
        salary_max:    Number(r.salary_range_max ?? 0),
        totalPool:     Number(r.total_pool ?? 0),
        deployed:      Number(r.deployed ?? 0),
        notDeployed:   Number(r.not_deployed ?? 0),
      }));
      setRoles(mapped);
    } catch (e) {
      setError(e.response?.data?.message || e.message || 'Failed to load roles');
      setRoles([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadRoles(); }, [loadRoles]);

  const rolesWithAvailability = useMemo(() =>
    roles.map((r) => ({ ...r, availability: getAvailability(r.tfi) })),
    [roles]
  );

  const totalRoles   = rolesWithAvailability.length;
  const aggregateTfi = totalRoles > 0
    ? (rolesWithAvailability.reduce((sum, r) => sum + r.tfi, 0) / totalRoles).toFixed(2)
    : '0.00';

  const healthStats = useMemo(() => ({
    low:      rolesWithAvailability.filter((r) => r.availability === 'low').length,
    balanced: rolesWithAvailability.filter((r) => r.availability === 'balanced').length,
    high:     rolesWithAvailability.filter((r) => r.availability === 'high').length,
  }), [rolesWithAvailability]);

  const highestTfiRole = totalRoles > 0
    ? rolesWithAvailability.reduce((max, r) => (r.tfi > max.tfi ? r : max))
    : null;
  const lowestTfiRole  = totalRoles > 0
    ? rolesWithAvailability.reduce((min, r) => (r.tfi < min.tfi ? r : min))
    : null;

  const sortedRolesForChart = useMemo(() => {
    const groupedData = rolesWithAvailability.map((r) => {
      const rawSeniority = r.seniority ?? '';
      const parts = r.role.split(' - ');
      const baseRole = parts[0].trim();
      const parsedSeniority = parts.length > 1 ? parts.slice(1).join(' - ').trim() : '';
      const seniority = rawSeniority || parsedSeniority;
      return { baseRole, role: r.role, seniority, tfi: r.tfi, availability: r.availability };
    });
    groupedData.sort((a, b) => b.tfi - a.tfi);
    return groupedData;
  }, [rolesWithAvailability]);

  const sortedRolesForTable = useMemo(() => {
    const filtered = rolesWithAvailability.filter((r) =>
      r.role.toLowerCase().includes(searchTerm.toLowerCase())
    );
    if (sortConfig.key) {
      filtered.sort((a, b) => {
        if (a[sortConfig.key] < b[sortConfig.key]) return sortConfig.direction === 'asc' ? -1 : 1;
        if (a[sortConfig.key] > b[sortConfig.key]) return sortConfig.direction === 'asc' ?  1 : -1;
        return 0;
      });
    }
    return filtered;
  }, [rolesWithAvailability, sortConfig, searchTerm]);

  const requestSort = (key) => setSortConfig((prev) => ({
    key,
    direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
  }));

  const getSortIndicator = (col) => {
    if (sortConfig.key !== col) return <span className="text-gray-300 ml-1">↕</span>;
    return sortConfig.direction === 'asc'
      ? <span className="ml-1">↑</span>
      : <span className="ml-1">↓</span>;
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-16 relative">
      <Navbar />

      <div className="max-w-8xl mx-auto space-y-12">

        {/* Page Header */}
        <div className="text-left mb-8">
          <h1 className="text-4xl font-black text-navy tracking-tight">TALENT AVAILABILITY & TFI MODULE</h1>
          <p className="text-gray-400 font-medium mt-2 uppercase text-xs tracking-widest">
            Monitoring Talent Frequency Index (TFI) across strategic enterprise roles.
          </p>
        </div>

        {loading && (
          <div className="bg-white border border-navy/10 rounded-2xl p-6 shadow-lg">Loading roles...</div>
        )}
        {!loading && error && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-red-800 shadow">
            <div className="font-bold mb-2">Failed to load roles</div>
            <div className="text-sm whitespace-pre-wrap">{error}</div>
          </div>
        )}
        {!loading && !error && totalRoles === 0 && (
          <div className="bg-white border border-navy/10 rounded-2xl p-6 shadow-lg">No roles found.</div>
        )}

        {!loading && !error && totalRoles > 0 && (
          <>
            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
              <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-2xl shadow-lg p-6 border border-blue-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-blue-600 text-sm font-semibold uppercase tracking-wider mb-2">Highest TFI Role</p>
                    <h3 className="text-2xl font-black text-blue-900">{highestTfiRole?.role}</h3>
                  </div>
                  <div className="bg-white rounded-xl px-4 py-3 shadow-md">
                    <div className="text-3xl font-black text-blue-900">{highestTfiRole?.tfi?.toFixed(2)}</div>
                    <div className="text-xs text-blue-600 font-semibold mt-1">TFI Score</div>
                  </div>
                </div>
              </div>
              <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-2xl shadow-lg p-6 border border-red-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-red-600 text-sm font-semibold uppercase tracking-wider mb-2">Lowest TFI Role</p>
                    <h3 className="text-2xl font-black text-red-900">{lowestTfiRole?.role}</h3>
                  </div>
                  <div className="bg-white rounded-xl px-4 py-3 shadow-md">
                    <div className="text-3xl font-black text-red-900">{lowestTfiRole?.tfi?.toFixed(2)}</div>
                    <div className="text-xs text-red-600 font-semibold mt-1">TFI Score</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 bg-white rounded-2xl shadow-lg p-6 border border-navy/10 flex flex-col">
                <div className="mb-6">
                  <h3 className="text-2xl font-semibold text-gray-900 mb-2">TFI Distribution Matrix</h3>
                  <p className="text-gray-500 text-sm">Sorted by Descending TFI Score</p>
                </div>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={sortedRolesForChart} margin={{ top: 10, right: 20, left: 55, bottom: 80 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                    <XAxis dataKey="role" interval={0} height={90}
                      tick={(props) => <TwoLineTick {...props} data={sortedRolesForChart} />}
                      label={{ value: 'Role & Seniority Level', position: 'insideBottom', offset: -12, fill: '#6B7280', fontSize: 12, fontWeight: 600 }}
                    />
                    <YAxis domain={[0, 1]} ticks={[0, 0.2, 0.4, 0.6, 0.8, 1.0]}
                      tick={{ fill: '#6B7280', fontSize: 12 }} width={40}
                      label={{ value: 'TFI Score', angle: -90, position: 'left', offset: 2, fill: '#6B7280', fontSize: 12, fontWeight: 600 }} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#fff', border: '1px solid #E5E7EB', borderRadius: '8px', padding: '12px' }}
                      formatter={(value) => [Number(value).toFixed(2), 'TFI Score']}
                      labelFormatter={(_, payload) => {
                        if (!payload?.length) return '';
                        const e = payload[0].payload;
                        return `${e.baseRole}${e.seniority ? ` — ${formatSeniority(e.seniority)}` : ''}`;
                      }}
                    />
                    <Legend verticalAlign="top" height={32} content={<AvailabilityLegend />} />
                    <Bar dataKey="tfi" radius={[8, 8, 0, 0]} name="TFI Score (0.00–1.00)">
                      {sortedRolesForChart.map((entry, index) => (
                        <Cell key={`cell-${index}`}
                          fill={entry.availability === 'low' ? '#DB0F24' : entry.availability === 'balanced' ? '#9CA3AF' : '#13123F'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="bg-white rounded-2xl shadow-lg p-8 border border-navy/10">
                <h3 className="text-2xl font-semibold text-gray-900 mb-8 text-center">Talent Health Distribution</h3>
                <div className="flex flex-col items-center gap-8">
                  <ResponsiveContainer width="100%" height={280}>
                    <PieChart>
                      <Pie data={[
                        { name: 'High (0.70-1.00)',     value: healthStats.high },
                        { name: 'Balanced (0.40-0.69)', value: healthStats.balanced },
                        { name: 'Low (0-0.39)',          value: healthStats.low },
                      ]} cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={2} dataKey="value">
                        {[{ color: '#13123F' }, { color: '#9CA3AF' }, { color: '#DB0F24' }].map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ backgroundColor: '#fff', border: '1px solid #E5E7EB', borderRadius: '8px', padding: '12px' }}
                        formatter={(value) => [`${value} Roles`, 'Count']} />
                      <text x="50%" y="45%" textAnchor="middle" dominantBaseline="middle"
                        style={{ fontSize: '36px', fontWeight: '800', fill: '#111827' }}>{totalRoles}</text>
                      <text x="50%" y="58%" textAnchor="middle" dominantBaseline="middle"
                        style={{ fontSize: '14px', fontWeight: '500', fill: '#6B7280' }}>Total Roles</text>
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="space-y-4 w-full text-sm px-2">
                    {[
                      { color: '#DB0F24', label: 'Low (0-0.39)',         count: healthStats.low },
                      { color: '#9CA3AF', label: 'Balanced (0.40-0.69)', count: healthStats.balanced },
                      { color: '#13123F', label: 'High (0.70-1.00)',     count: healthStats.high },
                    ].map(({ color, label, count }) => (
                      <div key={label} className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: color }} />
                          <span className="text-gray-700">{label}</span>
                        </div>
                        <span className="font-semibold text-gray-900">{count} Roles</span>
                      </div>
                    ))}
                  </div>
                  <div className="text-center pt-6 border-t border-gray-200 w-full">
                    <div className="text-sm text-gray-500 uppercase tracking-wider font-medium">Aggregate Market Mean</div>
                    <div className="text-3xl font-black text-gray-900 mt-2">{aggregateTfi}</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Talent Pool Table */}
            <div className="bg-white rounded-3xl shadow-lg p-6 border border-navy/10">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-8 gap-4">
                <h3 className="text-xl font-black text-gray-900 uppercase tracking-widest">Talent Pool Mapping</h3>
                <div className="flex items-center gap-3">
                  <div className="relative w-full lg:w-80 group">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                      <svg className="h-5 w-5 text-gray-400 group-focus-within:text-red-500 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                      </svg>
                    </div>
                    <input type="text" placeholder="Search strategic roles..."
                      className="block w-full pl-11 pr-10 py-2.5 border-2 border-gray-100 rounded-xl bg-gray-50 placeholder-gray-400 focus:outline-none focus:ring-4 focus:ring-red-100 focus:border-red-400 focus:bg-white text-sm transition-all shadow-inner"
                      value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
                    {searchTerm && (
                      <button onClick={() => setSearchTerm('')}
                        className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 transition-colors">
                        <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                        </svg>
                      </button>
                    )}
                  </div>

                  <div className="relative">
                    <button onClick={() => setDropdownOpen((v) => !v)}
                      className="flex items-center gap-2 bg-[#DB0F24] hover:bg-red-700 text-white text-sm font-semibold px-4 py-2.5 rounded-xl shadow transition-colors whitespace-nowrap">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                      </svg>
                      Add Roles
                      <svg className={`w-3 h-3 ml-1 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                    {dropdownOpen && (
                      <>
                        <div className="fixed inset-0 z-40" onClick={() => setDropdownOpen(false)} />
                        <div className="absolute right-0 top-full mt-2 w-52 bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden z-50">
                          <button onClick={() => { setDropdownOpen(false); setShowCreateRole(true); }}
                            className="flex items-center gap-3 w-full px-5 py-4 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors">
                            <svg className="w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                            </svg>
                            Create New Role
                          </button>
                          <div className="border-t border-gray-100" />
                          <button onClick={() => { setDropdownOpen(false); setShowAddTalent(true); }}
                            className="flex items-center gap-3 w-full px-5 py-4 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors">
                            <svg className="w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                            </svg>
                            Add Talent
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Table */}
              <div className="overflow-x-auto">
                <div className="max-h-[720px] overflow-y-auto rounded-2xl border border-gray-100">
                  <table className="w-full text-left text-sm">
                    <thead className="sticky top-0 z-20 bg-white">
                      <tr className="border-b-2 border-gray-100">
                        {[
                          { label: 'Strategic Role', key: 'role',         align: 'left'   },
                          { label: 'Seniority',      key: 'seniority',    align: 'left'   },
                          { label: 'TFI',            key: 'tfi',          align: 'left'   },
                          { label: 'Level',          key: 'availability', align: 'left'   },
                          { label: 'Total Pool',     key: 'totalPool',    align: 'center' },
                          { label: 'Deployed',       key: 'deployed',     align: 'center' },
                          { label: 'Not Deployed',   key: 'notDeployed',  align: 'center' },
                          { label: 'Salary Range',   key: 'salary_range', align: 'left'   },
                          { label: 'Talent Contact', key: null,           align: 'center' },
                          { label: 'Avg Fill',       key: 'days',         align: 'center' },
                          { label: 'Actions',        key: null,           align: 'center' },
                        ].map(({ label, key, align }) => (
                          <th key={label} onClick={() => key && requestSort(key)}
                            className={`py-3 px-4 text-gray-500 font-semibold text-xs uppercase tracking-wider whitespace-nowrap
                              ${key ? 'cursor-pointer hover:text-gray-800 transition-colors' : ''}
                              ${align === 'center' ? 'text-center' : 'text-left'}`}>
                            {label} {key && getSortIndicator(key)}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {sortedRolesForTable.length > 0 ? (
                        sortedRolesForTable.map((r, index) => (
                          <tr key={r.id ?? r.role}
                            className={`hover:bg-gray-50 transition-colors ${index % 2 ? 'bg-gray-50/40' : 'bg-white'}`}>
                            <td className="py-4 px-4"><span className="font-bold text-gray-900">{r.role}</span></td>
                            <td className="py-4 px-4">
                              <span className="text-gray-600 text-xs font-semibold uppercase tracking-wide">{formatSeniority(r.seniority)}</span>
                            </td>
                            <td className="py-4 px-4">
                              <span className="font-mono font-bold text-gray-900 text-sm">{Number(r.tfi).toFixed(2)}</span>
                            </td>
                            <td className="py-4 px-4"><AvailabilityPill type={r.availability} /></td>
                            <td className="py-4 px-4 text-center">
                              <span className="font-bold text-gray-900 text-base">{r.totalPool.toLocaleString()}</span>
                            </td>
                            <td className="py-4 px-4 text-center">
                              <span className="font-bold text-green-600 text-base">{r.deployed.toLocaleString()}</span>
                            </td>
                            <td className="py-4 px-4 text-center">
                              <span className="font-bold text-red-500 text-base">{r.notDeployed.toLocaleString()}</span>
                            </td>
                            <td className="py-4 px-4">
                              <div className="text-gray-900 font-semibold text-sm whitespace-nowrap">
                                {formatSalaryRange(r.salary_min, r.salary_max)}
                              </div>
                              <div className="text-gray-400 text-xs">Monthly Base</div>
                            </td>
                            <td className="py-4 px-4 text-center">
                              <button onClick={() => setViewContactsRole(r)}
                                className="border border-gray-300 hover:border-gray-400 text-gray-700 hover:text-gray-900 text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap">
                                View Contacts
                              </button>
                            </td>
                            <td className="py-4 px-4 text-center">
                              <div className="font-black text-gray-900 text-lg">{Number(r.days)}</div>
                              <div className="text-gray-400 text-xs">days</div>
                            </td>
                            <td className="py-4 px-4 text-center">
                              <div className="flex items-center justify-center gap-2">
                                <button onClick={() => setEditRole(r)}
                                  className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
                                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                  </svg>
                                </button>
                                <button onClick={() => setDeleteRole(r)}
                                  className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                  </svg>
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan="11" className="py-20 text-center">
                            <div className="text-gray-400 font-medium italic">No roles match your search criteria.</div>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
              <div className="text-center text-gray-400 mt-8 text-sm pt-8 border-t border-gray-200" />
            </div>
          </>
        )}
      </div>

      {/* ── Modals ── */}
      {showCreateRole && (
        <CreateRoleModal
          onClose={() => setShowCreateRole(false)}
          onCreated={(message) => { loadRoles(); showSuccess(message); }}
        />
      )}
      {showAddTalent && (
        <AddTalentModal roles={roles} onClose={() => setShowAddTalent(false)} onCreated={(message) => { loadRoles(); showSuccess(message); }} />
      )}
      {viewContactsRole && (
        <ViewContactsModal role={viewContactsRole} onClose={() => setViewContactsRole(null)} onUpdated={(message) => { loadRoles(); if (message) showSuccess(message); }} />
      )}
      {editRole && (
        <EditSalaryModal role={editRole} onClose={() => setEditRole(null)} onUpdated={(message) => { loadRoles(); showSuccess(message); }} />
      )}

      {/* ── Delete Role Dialog ── */}
      {deleteRole && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => !deleting && setDeleteRole(null)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 overflow-hidden">
            <div className="bg-[#13123F] px-8 py-6">
              <h2 className="text-xl font-black text-white tracking-tight">ARCHIVE ROLE</h2>
              <p className="text-white/50 text-xs font-semibold uppercase tracking-widest mt-1">Role and its talents will be archived</p>
            </div>
            <div className="px-8 py-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
                  <svg className="w-6 h-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                  </svg>
                </div>
                <div>
                  <p className="text-gray-900 font-semibold text-base">
                    Archive{' '}
                    <span className="text-[#DB0F24]">
                      {deleteRole.role}{deleteRole.seniority ? ` - ${formatSeniority(deleteRole.seniority)}` : ''}
                    </span>?
                  </p>
                  <p className="text-gray-500 text-sm mt-2">
                    This will archive the role and all talents assigned to it. You can restore it by creating a role with the same name and seniority.
                  </p>
                  {/* ── Deployed warning — blocks archive ── */}
                  {deleteRole.deployed > 0 && (
                    <div className="mt-3 flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
                      <svg className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                      </svg>
                      <p className="text-amber-700 text-xs font-semibold">
                        {deleteRole.deployed} talent{deleteRole.deployed !== 1 ? 's are' : ' is'} currently deployed.
                        Undeploy them before archiving this role.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
            <div className="px-8 pb-6 flex items-center justify-end gap-3">
              <button onClick={() => setDeleteRole(null)} disabled={deleting}
                className="px-6 py-2.5 text-sm font-black bg-gray-100 text-navy hover:bg-gray-200 uppercase tracking-wider rounded-xl transition-colors disabled:opacity-50">
                Cancel
              </button>
              {/* Archive button disabled when any talent is deployed */}
              <button
                disabled={deleting || deleteRole.deployed > 0}
                onClick={async () => {
                  setDeleting(true);
                  try {
                    const roleName = `${deleteRole.role}${deleteRole.seniority ? ` - ${formatSeniority(deleteRole.seniority)}` : ''}`;
                    await api.delete(`/roles/${deleteRole.id}`);
                    setDeleteRole(null);
                    loadRoles();
                    showSuccess(`"${roleName}" has been archived.`);
                  } catch (e) {
                    alert(e.response?.data?.error || 'Failed to archive role.');
                  } finally {
                    setDeleting(false);
                  }
                }}
                className="px-8 py-2.5 bg-[#DB0F24] hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-black uppercase tracking-wider rounded-xl shadow transition-colors">
                {deleting ? 'Archiving...' : 'Archive Role'}
              </button>
            </div>
          </div>
        </div>
      )}

      {successToast.visible && (
        <SuccessToast message={successToast.message} onClose={hideSuccess} />
      )}
    </div>
  );
}