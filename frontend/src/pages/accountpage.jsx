import React, { useEffect, useState } from 'react';
import api from '../utils/apiHelper';
import CreateAccountModal from '../components/content/accountpageModal/createAccountModal';
import AccountInfoDrawer from '../components/content/accountpageModal/accountInfoDrawer';
import AddProjectDrawer from '../components/content/accountpageModal/addProjectDrawer';
import ProjectDetailsDrawer from '../components/content/accountpageModal/projectDetailsDrawer';
import EditRequisitionModal from '../components/content/accountpageModal/editRequisitionModal';
import EditProjectDrawer from '../components/content/accountpageModal/editProjectDrawer';
import EditAccountModal from '../components/content/accountpageModal/editAccountModal';
import { Calculator, SquarePen, CheckCircle } from "lucide-react";

// ── Success Modal ────────────────────────────────────────────
function SuccessModal({ message, onClose }) {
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
        <button
          onClick={onClose}
          className="flex-shrink-0 text-gray-300 hover:text-gray-500 transition-colors text-lg leading-none ml-1"
          aria-label="Dismiss"
        >
          ×
        </button>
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
// ────────────────────────────────────────────────────────────

// ── Confirm Delete Modal ─────────────────────────────────────
function ConfirmDeleteModal({ accountName, onConfirm, onCancel }) {
  return (
    <>
      {/* Scrim */}
      <div className="fixed inset-0 bg-black/50 backdrop-blur-[2px] z-[9998]" onClick={onCancel} />
      {/* Dialog */}
      <div className="fixed inset-0 z-[9999] flex items-center justify-center px-4">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm border border-slate-100 overflow-hidden">
          {/* Icon + text */}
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
            <p className="text-base font-extrabold text-gray-900 uppercase tracking-wide leading-snug">
              Delete this account?
            </p>
            <p className="text-sm font-semibold text-slate-400 leading-relaxed">
              <span className="text-gray-700 font-bold">"{accountName}"</span> will be permanently removed. This action cannot be undone.
            </p>
          </div>
          {/* Divider */}
          <div className="border-t border-slate-100 mx-6" />
          {/* Actions */}
          <div className="px-6 py-4 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onCancel}
              className="h-10 px-6 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-500 text-sm font-extrabold uppercase tracking-[0.12em] transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className="h-10 px-6 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-extrabold uppercase tracking-[0.12em] transition-colors"
            >
              Delete
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
// ─────────────────────────────────────────────────────────────

const monthNames = ["Jan", "Feb", "March", "April", "May", "June", "July", "Aug", "Sept", "Oct", "Nov", "Dec"];

const normalizeRequisition = (r) => ({
  requisition_id:      r.requisition_id,
  role:                r.role_name || r.role || '',
  role_id:             r.role_id,
  seniority:           r.seniority || '',
  quantity:            r.amount ?? r.quantity ?? 1,
  qualifiedCandidates: r.qualified ?? r.qualifiedCandidates ?? 0,
  status:              r.status_display || r.status || 'Not Filled',
  openDate:            r.open_date || r.openDate || '',
  fillDate:            r.fill_date || r.fillDate || '',
  contractors:         r.contractors || [],
});

export default function AccountsPage() {
  const [accounts, setAccounts] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [tooltip, setTooltip] = useState({ visible: false, x: 0, y: 0, label: '', value: 0 });
  const [hoveredIndex, setHoveredIndex] = useState(null);
  const [tableSortConfig, setTableSortConfig] = useState({ key: 'account_name', direction: 'asc' });
  const svgRef = React.useRef(null);
  const [showAccountInfoModal, setShowAccountInfoModal] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditingPoc, setIsEditingPoc] = useState(false);
  const [pocs, setPocs] = useState([]);
  const [isEditingManager, setIsEditingManager] = useState(false);
  const [managerForm, setManagerForm] = useState({ name: '' });
  const [showAddProjectDrawer, setShowAddProjectDrawer] = useState(false);
  const [showProjectDetailsDrawer, setShowProjectDetailsDrawer] = useState(false);
  const [selectedProject, setSelectedProject] = useState(null);
  const [projectForm, setProjectForm] = useState({ name: '', startDate: '', endDate: '', status: 'ongoing' });
  const [drawerProjects, setDrawerProjects] = useState([]);
  const [editingRequisition, setEditingRequisition] = useState(null);
  const [showEditRequisitionModal, setShowEditRequisitionModal] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [showEditProjectDrawer, setShowEditProjectDrawer] = useState(false);

  // ── Edit Account Modal state ─────────────────────────────
  const [editingAccount, setEditingAccount] = useState(null);
  const [showEditAccountModal, setShowEditAccountModal] = useState(false);
  // ─────────────────────────────────────────────────────────

  // ── Success modal state ──────────────────────────────────
  const [successModal, setSuccessModal] = useState({ visible: false, message: '' });
  const showSuccess = (message) => setSuccessModal({ visible: true, message });
  const hideSuccess = () => setSuccessModal({ visible: false, message: '' });
  // ─────────────────────────────────────────────────────────

  // ── Delete confirmation modal state ─────────────────────
  const [deleteConfirm, setDeleteConfirm] = useState(null); // null | { account }
  // ─────────────────────────────────────────────────────────

  // ── Lock body scroll when any drawer is open ────────────
  const isAnyDrawerOpen = showAccountInfoModal || showAddProjectDrawer || showProjectDetailsDrawer || showEditProjectDrawer;
  useEffect(() => {
    if (isAnyDrawerOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [isAnyDrawerOpen]);
  // ─────────────────────────────────────────────────────────

  useEffect(() => {
    const loadData = async () => {
      try {
        const [accountsRes, usersRes] = await Promise.all([
          api.get('/accounts'),
          api.get('/admins'),
        ]);
        setAccounts(accountsRes.data.accounts || []);
        setUsers(usersRes.data || []);
      } catch (err) {
        console.error("Failed to load account data:", err);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  // Latest snapshot per account (for table, categorization)
  const currentAccounts = Object.values(
    accounts.reduce((acc, a) => {
      if (!a.snapshot_date) {
        if (!acc[a.account_id]) acc[a.account_id] = a;
        return acc;
      }
      if (!acc[a.account_id] || a.snapshot_date > acc[a.account_id].snapshot_date)
        acc[a.account_id] = a;
      return acc;
    }, {})
  );

  // All-time revenue per account
  const allTimeRevenueByAccount = (() => {
    const byAccount = {};
    accounts.forEach(a => {
      if (!a.snapshot_date) return;
      if (!byAccount[a.account_id]) byAccount[a.account_id] = { account_name: a.account_name, snaps: {} };
      const monthKey = a.snapshot_date.slice(0, 7);
      const existing = byAccount[a.account_id].snaps[monthKey];
      if (!existing || a.snapshot_date > existing.snapshot_date)
        byAccount[a.account_id].snaps[monthKey] = a;
    });

    return Object.entries(byAccount).map(([id, { account_name, snaps }]) => {
      const sorted = Object.values(snaps).sort((a, b) => a.snapshot_date.localeCompare(b.snapshot_date));
      let total = sorted.length > 0 ? Number(sorted[0].total_revenue) : 0;
      for (let i = 1; i < sorted.length; i++) {
        const delta = Number(sorted[i].total_revenue) - Number(sorted[i - 1].total_revenue);
        if (delta > 0) total += delta;
      }
      return { account_id: Number(id), account_name, allTimeRevenue: total };
    }).filter(a => a.allTimeRevenue > 0);
  })();

  const totalAllTimeRevenue = allTimeRevenueByAccount.reduce((sum, a) => sum + a.allTimeRevenue, 0);

  // Build last 7 months dynamically
  const chartMonths = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() - i);
    chartMonths.push({
      year: d.getFullYear(),
      month: d.getMonth(),
      label: monthNames[d.getMonth()],
      key: `${d.getFullYear()}-${monthNames[d.getMonth()]}`
    });
  }

  const monthlyTotals = accounts.reduce((result, curr) => {
    if (!curr.snapshot_date) return result;
    const parts = curr.snapshot_date.split('-');
    const mName = monthNames[parseInt(parts[1], 10) - 1];
    const key = `${parts[0]}-${mName}`;
    if (!result[key]) result[key] = {};
    if (!result[key][curr.account_id] ||
        curr.snapshot_date > result[key][curr.account_id].snapshot_date) {
      result[key][curr.account_id] = curr;
    }
    return result;
  }, {});

  const monthlyData = chartMonths.map(({ key, label }) => {
    const snapshots = Object.values(monthlyTotals[key] || {});
    const revenue = snapshots.reduce((sum, a) => sum + Number(a.total_revenue), 0);
    return { month: label, revenue };
  });

  const highestRevenue = Math.max(...monthlyData.map(d => d.revenue), 1000000);
  const maxVal = highestRevenue * 1.2;
  const chartHeight = 260;

  const steps = [
    { y: 20, percent: 1.0 },
    { y: 80, percent: 0.75 },
    { y: 140, percent: 0.5 },
    { y: 200, percent: 0.25 },
    { y: 260, percent: 0 }
  ];

  const getYa = (revenue) => chartHeight - ((revenue / maxVal) * (chartHeight - 20));

  const strategicPartners = currentAccounts.filter(a =>
    a.status !== 'archived' && a.status !== 'inactive' &&
    (a.apv_score || 0) >= 30000 && (a.tfi_score || 0) >= 0.60
  );
  const growthPotential = currentAccounts.filter(a =>
    a.status !== 'archived' && a.status !== 'inactive' &&
    (a.apv_score || 0) >= 30000 && (a.tfi_score || 0) < 0.60
  );
  const revenueAtRisk = currentAccounts.filter(a =>
    a.status === 'archived' ||
    (a.status !== 'inactive' && (a.apv_score || 0) < 30000 && (a.tfi_score || 0) >= 0.60)
  );
  const deprioritize = currentAccounts.filter(a =>
    a.status === 'inactive' ||
    (a.status !== 'archived' && (a.apv_score || 0) < 30000 && (a.tfi_score || 0) < 0.60)
  );

  const requestTableSort = (key) => {
    setTableSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  const getTableSortIndicator = (col) => {
    if (tableSortConfig.key !== col) return <span className="text-slate-300 ml-1">↕</span>;
    return tableSortConfig.direction === 'asc'
      ? <span className="text-navy ml-1">↑</span>
      : <span className="text-navy ml-1">↓</span>;
  };

  const displayAccounts = (() => {
    const filtered = currentAccounts.filter(acc =>
      acc.account_name.toLowerCase().includes(searchTerm.toLowerCase())
    );
    if (!tableSortConfig.key) return filtered;
    return [...filtered].sort((a, b) => {
      const aVal = a[tableSortConfig.key] ?? '';
      const bVal = b[tableSortConfig.key] ?? '';
      if (aVal < bVal) return tableSortConfig.direction === 'asc' ? -1 : 1;
      if (aVal > bVal) return tableSortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });
  })();

  const handleOpenAccountDrawer = async (a) => {
    setSelectedAccount(a);
    setPocs(
      (a.contacts || []).map(c => ({
        contact_id:  c.contact_id,
        name:        c.name        || '',
        position:    c.role        || '',
        email:       c.email       || '',
        countryCode: c.phone_country_code || '+1',
        phone:       c.phone       || '',
        platform:    c.phone_type  || '',
      }))
    );
    setIsEditingPoc(false);
    setIsEditingManager(false);
    const assignedUser = users.find(u => u.user_id === a.user_id);
    setManagerForm({ name: assignedUser ? assignedUser.user_name : '' });
    setProjectForm({ name: '', startDate: '', endDate: '', status: 'ongoing' });
    setShowProjectDetailsDrawer(false);
    setSelectedProject(null);
    setShowAccountInfoModal(true);

    try {
      const res = await api.get(`/accounts/${a.account_id}/projects`);
      setDrawerProjects(
        (res.data.projects || []).map(p => ({
          project_id:     p.project_id,
          name:           p.project_name,
          status:         p.project_status,
          stored_status:  p.stored_status || p.project_status,
          start_date:     p.start_date || '',
          end_date:       p.end_date   || '',
          talents:        `${p.requisition_count} Requisition${p.requisition_count !== 1 ? 's' : ''}`,
          requisitions:   [],
        }))
      );
    } catch (err) {
      console.error('Failed to load projects:', err);
      setDrawerProjects([]);
    }
  };

  const handleSaveManager = async (userName) => {
    const user = users.find(u => u.user_name === userName);
    const user_id = user ? user.user_id : null;
    try {
      await api.put(`/accounts/${selectedAccount.account_id}`, { user_id });
      setSelectedAccount(prev => ({ ...prev, user_id }));
      setManagerForm({ name: userName });
      setAccounts(prev => prev.map(a => a.account_id === selectedAccount.account_id ? { ...a, user_id } : a));
    } catch (err) {
      console.error('Failed to update account manager:', err);
    }
  };

  const computeAccountStatus = (projects) => {
    const today = new Date().toISOString().split('T')[0];
    const hasActive = projects.some((p) => {
      const s = p.stored_status || p.status;
      if (s === 'on hold') return true;
      if (s === 'ongoing') return !p.end_date || p.end_date > today;
      return false;
    });
    return hasActive ? 'active' : 'inactive';
  };

  const handleSaveProject = async (updatedForm) => {
    try {
      const res = await api.put(`/projects/${editingProject.project_id}`, {
        project_name: updatedForm.name,
        status:       updatedForm.status,
        start_date:   updatedForm.startDate,
        end_date:     updatedForm.endDate,
      });
      const saved = res.data;
      const updatedProjects = drawerProjects.map((p) =>
        p.project_id === editingProject.project_id
          ? { ...p, name: saved.project_name ?? updatedForm.name, status: saved.status ?? updatedForm.status, stored_status: saved.stored_status ?? updatedForm.status, start_date: saved.start_date ?? updatedForm.startDate, end_date: saved.end_date ?? updatedForm.endDate }
          : p
      );
      setDrawerProjects(updatedProjects);
      const newAccountStatus = computeAccountStatus(updatedProjects);
      const id = selectedAccount.account_id;
      setAccounts(prev => prev.map(a => a.account_id === id ? { ...a, status: newAccountStatus } : a));
      setSelectedAccount(prev => ({ ...prev, status: newAccountStatus }));
      showSuccess(`"${updatedForm.name}" has been updated.`);
      setShowEditProjectDrawer(false);
      setEditingProject(null);
    } catch (err) {
      const msg = err.response?.data?.error || 'Failed to update project.';
      throw new Error(msg);
    }
  };

  const handleSavePocs = async (updatedPocs, deletedIds) => {
    try {
      for (const id of deletedIds) {
        await api.delete(`/contacts/${id}`);
      }
      for (let i = 0; i < updatedPocs.length; i++) {
        const poc = updatedPocs[i];
        const payload = {
          name:               poc.name,
          role:               poc.position,
          email:              poc.email,
          phone:              poc.phone,
          phone_country_code: poc.countryCode,
          phone_type:         poc.platform,
          is_primary:         i === 0,
        };
        if (poc.contact_id) {
          await api.put(`/contacts/${poc.contact_id}`, payload);
        } else {
          await api.post(`/accounts/${selectedAccount.account_id}/contacts`, payload);
        }
      }
      const refreshed = await api.get('/accounts');
      setAccounts(refreshed.data.accounts || []);
      const refreshedAccount = (refreshed.data.accounts || []).find(
        a => a.account_id === selectedAccount.account_id
      );
      if (refreshedAccount) {
        setPocs(
          (refreshedAccount.contacts || []).map(c => ({
            contact_id:  c.contact_id,
            name:        c.name        || '',
            position:    c.role        || '',
            email:       c.email       || '',
            countryCode: c.phone_country_code || '+1',
            phone:       c.phone       || '',
            platform:    c.phone_type  || '',
          }))
        );
      }
    } catch (err) {
      console.error('Failed to save contacts:', err);
    }
  };

  const handleCloseAll = () => {
    setShowAccountInfoModal(false);
    setShowAddProjectDrawer(false);
    setShowProjectDetailsDrawer(false);
    setSelectedAccount(null);
    setSelectedProject(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-whitee">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-navy/20 border-t-primary rounded-full animate-spin mx-auto mb-3"></div>
          <div className="text-sm font-medium text-navy/70">Loading...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-16 relative">

      {/* ── Success Modal ── */}
      {successModal.visible && (
        <SuccessModal message={successModal.message} onClose={hideSuccess} />
      )}

      {/* ── Delete Confirmation Modal ── */}
      {deleteConfirm && (
        <ConfirmDeleteModal
          accountName={deleteConfirm.account.account_name}
          onCancel={() => setDeleteConfirm(null)}
          onConfirm={async () => {
            const account = deleteConfirm.account;
            setDeleteConfirm(null);
            try {
              await api.delete(`/accounts/${account.account_id}`);
              setAccounts((prev) => prev.filter((a) => a.account_id !== account.account_id));
              showSuccess(`"${account.account_name}" has been successfully deleted.`);
            } catch (err) {
              console.error('Failed to delete account:', err);
            }
          }}
        />
      )}

      <CreateAccountModal
        isOpen={isCreateModalOpen}
        users={users}
        onClose={() => setIsCreateModalOpen(false)}
        onCreate={async (newAccountData) => {
          try {
            const accountRes = await api.post('/accounts', {
              account_name: newAccountData.accountName,
              industry:     newAccountData.industry,
              country:      newAccountData.location,
              user_id:      newAccountData.userId,
            });
            const newAccount = accountRes.data;
            for (let i = 0; i < newAccountData.pocs.length; i++) {
              const poc = newAccountData.pocs[i];
              if (!poc.name.trim()) continue;
              await api.post(`/accounts/${newAccount.account_id}/contacts`, {
                name:               poc.name,
                role:               poc.position,
                email:              poc.email,
                phone:              poc.phone,
                phone_country_code: poc.countryCode,
                phone_type:         poc.platform,
                is_primary:         i === 0,
              });
            }
            const refreshed = await api.get('/accounts');
            setAccounts(refreshed.data.accounts || []);
            setIsCreateModalOpen(false);
            showSuccess(`Account "${newAccountData.accountName}" created successfully.`);
          } catch (err) {
            console.error('Failed to create account:', err);
            throw err;
          }
        }}
      />

      <style>{`
        @keyframes drawLine {
          from { stroke-dashoffset: 1000; }
          to { stroke-dashoffset: 0; }
        }
        @keyframes fillBar {
          from { transform: scaleX(0); }
          to { transform: scaleX(1); }
        }
      `}</style>

      <div className="max-w-8xl mx-auto space-y-12">

        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-4xl md:text-4xl font-extrabold text-navy uppercase tracking-tight">
              Account Ranking & Categorization
            </h1>
            <p className="text-gray-400 font-medium mt-2 uppercase text-xs tracking-widest">
              Portfolio Analytics
            </p>
          </div>
          <button 
            onClick={() => (window.location.href = "/calculator")}
            className="bg-black hover:bg-gray-800 text-white px-5 py-2.5 rounded-lg font-bold text-sm uppercase tracking-wider transition-all shadow-md flex items-center gap-2 self-start md:self-center group"
          >
            <Calculator size={18} className="group-hover:scale-110 transition-transform" />
            <span>Margin Calculator</span>
          </button>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Revenue Chart */}
          <div className="lg:col-span-2 bg-whitee rounded-xl border border-navy/10 p-6 shadow-lg flex flex-col">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-2xl font-semibold text-gray-900 mb-2">
                  Revenue Growth Momentum
                </h3>
                <p className="text-gray-500 text-sm mb-8">
                  {chartMonths[0].label} {chartMonths[0].year} - {chartMonths[chartMonths.length - 1].label} {chartMonths[chartMonths.length - 1].year}
                </p>
              </div>
              <div className="text-sm font-medium text-primary bg-primary/10 px-3 py-1.5 rounded-full mb-8">
                Actual Revenue
              </div>
            </div>

            <div className="w-full flex-1 min-h-0 relative">
              <svg ref={svgRef} viewBox="0 0 940 380" preserveAspectRatio="none" className="w-full h-full">
                <g stroke="#e5e7eb" strokeWidth="1">
                  {steps.map(step => (
                    <line key={step.y} x1="60" y1={step.y} x2="900" y2={step.y} />
                  ))}
                </g>
                <g fill="#6b7280" fontSize="13" fontWeight="500">
                  {steps.map(step => (
                    <text key={step.y} x="0" y={step.y + 4}>
                      ${((maxVal * step.percent) / 1000000).toFixed(2)}M
                    </text>
                  ))}
                </g>
                <defs>
                  <linearGradient id="lineGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#DB0F24" />
                    <stop offset="100%" stopColor="#13123F" />
                  </linearGradient>
                </defs>
                <polyline
                  fill="none"
                  stroke="url(#lineGradient)"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray="1000"
                  strokeDashoffset="1000"
                  style={{ animation: 'drawLine 1.5s ease-out forwards' }}
                  points={monthlyData.map((d, i) =>
                    `${60 + (i * 130)},${getYa(d.revenue)}`
                  ).join(" ")}
                />
                {monthlyData.map((d, i) => {
                  const cx = 60 + (i * 130);
                  const cy = getYa(d.revenue);
                  const isHovered = hoveredIndex === i;
                  return (
                    <g
                      key={d.month}
                      onMouseEnter={() => {
                        setHoveredIndex(i);
                        const rect = svgRef.current?.getBoundingClientRect();
                        const scaleX = rect ? rect.width / 940 : 1;
                        const scaleY = rect ? rect.height / 380 : 1;
                        const pixelX = cx * scaleX;
                        const pixelY = cy * scaleY;
                        setTooltip({ visible: true, x: pixelX, y: pixelY, label: d.month, value: d.revenue });
                      }}
                      onMouseLeave={() => {
                        setHoveredIndex(null);
                        setTooltip(t => ({ ...t, visible: false }));
                      }}
                      className="cursor-pointer"
                    >
                      {isHovered && (
                        <circle cx={cx} cy={cy} r="10" fill="rgba(219, 15, 36, 0.15)" className="animate-pulse" />
                      )}
                      <circle
                        cx={cx}
                        cy={cy}
                        r={isHovered ? 8 : 6}
                        fill="white"
                        stroke="url(#lineGradient)"
                        strokeWidth="2.5"
                        className="transition-all duration-150"
                      />
                      <text x={cx} y="300" textAnchor="middle" fill="#6b7280" fontSize="13" fontWeight="600">
                        {d.month}
                      </text>
                    </g>
                  );
                })}
              </svg>

              {tooltip.visible && (
                <div
                  className="absolute bg-white rounded-lg shadow-lg border border-gray-200 pointer-events-none z-50 transition-all duration-200"
                  style={{
                    left: `${tooltip.x}px`,
                    top: `${tooltip.y - 65}px`,
                    transform: 'translateX(-50%)',
                    minWidth: '140px'
                  }}
                >
                  <div className="px-3.5 py-3">
                    <div className="text-sm font-semibold text-gray-900">
                      Month: <span className="font-bold text-red-600">{tooltip.label}</span>
                    </div>
                    <div className="text-sm font-semibold text-gray-900 mt-1">
                      Revenue: ${(tooltip.value / 1000000).toFixed(2)}M
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Top Performance */}
          <div className="bg-whitee rounded-xl border border-navy/10 p-6 shadow-lg">
            <h3 className="text-2xl font-semibold text-gray-900 mb-2">Top Performance</h3>
            <p className="text-gray-500 text-sm mb-6">% of All-Time Portfolio Revenue</p>
            <div className="space-y-4">
              {[...allTimeRevenueByAccount]
                .sort((a, b) => b.allTimeRevenue - a.allTimeRevenue)
                .slice(0, 8)
                .map((a, idx) => (
                  <div key={a.account_id} className="space-y-2">
                    <div className="flex justify-between text-sm items-center">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded bg-primary/10 text-primary flex items-center justify-center text-[12px] font-bold">
                          {idx + 1}
                        </span>
                        <span className="font-semibold text-base text-navy truncate">{a.account_name}</span>
                      </div>
                      <span className="text-navy font-semibold ml-2">
                        {Math.round((a.allTimeRevenue / totalAllTimeRevenue) * 100)}%
                      </span>
                    </div>
                    <div className="w-full bg-navy/10 h-2 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-primary to-navy"
                        style={{
                          width: `${(a.allTimeRevenue / totalAllTimeRevenue) * 100}%`,
                          animation: `fillBar ${0.5 + ((a.allTimeRevenue / totalAllTimeRevenue) * 0.5)}s ease-out ${idx * 0.1}s both`,
                          transformOrigin: 'left',
                          transition: 'width 0.8s ease-out'
                        }}
                      />
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>

        {/* Categorization Matrix */}
        <div className="bg-whitee rounded-xl border border-navy/10 p-6 shadow-lg">
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">Strategic Account Ranking</h2>
          <p className="text-gray-500 text-sm mb-6">TFI Score vs APV Magnitude Matrix</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

            <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-4 min-h-[160px]">
              <div className="text-base font-semibold text-emerald-700 mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-emerald-500 rounded-full"></span>
                  Strategic Partners
                </div>
                <span className="bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded text-[10px] font-bold">
                  {strategicPartners.length}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {strategicPartners.map(a => (
                  <span key={a.account_id} className="bg-white border border-emerald-200 px-3 py-1.5 rounded-md text-xs font-medium text-gray-700 hover:shadow-sm transition-shadow">
                    {a.account_name}
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-lg bg-rose-50 border border-rose-200 p-4 min-h-[160px]">
              <div className="text-base font-semibold text-rose-700 mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-rose-500 rounded-full"></span>
                  Revenue At Risk
                </div>
                <span className="bg-rose-100 text-rose-700 px-2 py-0.5 rounded text-[10px] font-bold">
                  {revenueAtRisk.length}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {revenueAtRisk.map(a => (
                  <span key={a.account_id} className="bg-white border border-rose-200 px-3 py-1.5 rounded-md text-xs font-medium text-gray-700 hover:shadow-sm transition-shadow">
                    {a.account_name}
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-lg bg-blue-50 border border-blue-200 p-4 min-h-[160px]">
              <div className="text-base font-semibold text-blue-700 mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                  Growth Potential
                </div>
                <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded text-[10px] font-bold">
                  {growthPotential.length}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {growthPotential.map(a => (
                  <span key={a.account_id} className="bg-white border border-blue-200 px-3 py-1.5 rounded-md text-xs font-medium text-gray-700 hover:shadow-sm transition-shadow">
                    {a.account_name}
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-lg bg-gray-50 border border-gray-200 p-4 min-h-[160px]">
              <div className="text-base font-semibold text-gray-600 mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-gray-400 rounded-full"></span>
                  Deprioritize
                </div>
                <span className="bg-gray-200 text-gray-600 px-2 py-0.5 rounded text-[10px] font-bold">
                  {deprioritize.length}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {deprioritize.map(a => (
                  <span key={a.account_id} className="bg-white border border-gray-200 px-3 py-1.5 rounded-md text-smfont-medium text-gray-500 hover:shadow-sm transition-shadow">
                    {a.account_name}
                  </span>
                ))}
              </div>
            </div>

          </div>
        </div>

        {/* TABLE */}
        <div className="bg-white rounded-xl border border-navy/10 overflow-hidden shadow-lg">
          <div className="px-6 py-4 bg-white border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-2xl font-bold text-slate-900">Live Accounts Directory</h3>
            <div className="flex items-center gap-4">
              <input
                type="search"
                placeholder="Search accounts..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-72 border border-navy/20 rounded-lg px-4 py-2 text-sm bg-white focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all"
              />
              <button
                className="bg-red-600 hover:bg-red-700 text-white font-bold px-5 py-2 rounded-lg shadow flex items-center gap-2 transition-all"
                onClick={() => setIsCreateModalOpen(true)}
              >
                <span className="text-lg font-bold">+</span>
                CREATE ACCOUNT
              </button>
            </div>
          </div>

          <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-white z-10">
                <tr className="bg-navy/5 border-b border-navy/10">
                  <th onClick={() => requestTableSort('account_name')} className="py-3 px-6 text-base font-bold text-navy uppercase tracking-wide cursor-pointer hover:bg-slate-100 transition-colors select-none">
                    <div className="flex items-center">Account Name{getTableSortIndicator('account_name')}</div>
                  </th>
                  <th onClick={() => requestTableSort('active_placement_count')} className="py-3 px-6 text-base font-bold text-navy uppercase tracking-wide cursor-pointer hover:bg-slate-100 transition-colors select-none text-center">
                    <div className="flex items-center justify-center">Hires{getTableSortIndicator('active_placement_count')}</div>
                  </th>
                  <th onClick={() => requestTableSort('tfi_score')} className="py-3 px-6 text-base font-bold text-navy uppercase tracking-wide cursor-pointer hover:bg-slate-100 transition-colors select-none text-center">
                    <div className="flex items-center justify-center">TFI{getTableSortIndicator('tfi_score')}</div>
                  </th>
                  <th onClick={() => requestTableSort('apv_score')} className="py-3 px-6 text-base font-bold text-navy uppercase tracking-wide cursor-pointer hover:bg-slate-100 transition-colors select-none text-center">
                    <div className="flex items-center justify-center">APV{getTableSortIndicator('apv_score')}</div>
                  </th>
                  <th onClick={() => requestTableSort('status')} className="py-3 px-6 text-base font-bold text-navy uppercase tracking-wide cursor-pointer hover:bg-slate-100 transition-colors select-none text-center">
                    <div className="flex items-center justify-center">Status{getTableSortIndicator('status')}</div>
                  </th>
                  <th className="py-3 px-6 text-base font-bold text-navy uppercase tracking-wide text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy/5">
                {displayAccounts.map((a) => (
                  <tr key={a.account_id} className="hover:bg-navy/5 transition-colors">
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenAccountDrawer(a)}
                          className="font-semibold text-base text-navy hover:text-red-600 transition-colors cursor-pointer"
                        >
                          {a.account_name}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenAccountDrawer(a)}
                          title={`View ${a.account_name} details`}
                          className="flex-shrink-0 w-[18px] h-[18px] rounded-full flex items-center justify-center text-navy/30 hover:text-navy hover:bg-navy/10 transition-colors"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="w-[14px] h-[14px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                            <circle cx="12" cy="12" r="10" />
                            <line x1="12" y1="8" x2="12" y2="8" strokeWidth="3" strokeLinecap="round" />
                            <line x1="12" y1="12" x2="12" y2="16" strokeLinecap="round" />
                          </svg>
                        </button>
                      </div>
                      <div className="text-base text-navy/60 mt-0.5">
                        {a.industry} • {a.location || a.country}
                      </div>
                    </td>
                    <td className="py-4 px-6 text-base font-medium text-navy text-center">{a.active_placement_count ?? 0}</td>
                    <td className="py-4 px-6 text-base font-semibold text-navy text-center">{(a.tfi_score ?? 0).toFixed(2)}</td>
                    <td className="py-4 px-6 text-base font-semibold text-navy text-center">
                      ${(a.apv_score ?? 0) >= 1000 ? `${((a.apv_score ?? 0) / 1000).toFixed(1)}k` : (a.apv_score ?? 0).toFixed(0)}
                    </td>
                    <td className="py-4 px-6 text-center">
                      <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                        a.status === 'active'
                          ? 'bg-green-100 text-green-700'
                          : a.status === 'archived'
                          ? 'bg-gray-100 text-gray-700'
                          : 'bg-red-100 text-red-700'
                      }`}>
                        {(a.status || 'active').charAt(0).toUpperCase() + (a.status || 'active').slice(1)}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-center">
                      <div className="flex items-center justify-center gap-2">
                        {/* ── Edit → opens EditAccountModal, NOT the drawer ── */}
                        <button
                          type="button"
                          onClick={() => {
                            setEditingAccount(a);
                            setShowEditAccountModal(true);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold uppercase tracking-wide text-navy/60 hover:text-navy hover:bg-navy/10 transition-colors"
                          title="Edit account"
                        >
                          <SquarePen className="w-4 h-4" />
                          Edit
                        </button>
                        {/* ── Delete → opens ConfirmDeleteModal ── */}
                        <button
                          type="button"
                          onClick={() => setDeleteConfirm({ account: a })}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold uppercase tracking-wide text-red-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                          title="Delete account"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                            <polyline points="3 6 5 6 21 6" strokeLinecap="round" strokeLinejoin="round" />
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
                            <path strokeLinecap="round" strokeLinejoin="round" d="M10 11v6M14 11v6" />
                            <path strokeLinecap="round" strokeLinejoin="round" d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2" />
                          </svg>
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ── Drawers & Modals ─────────────────────────────────── */}

      {/* Account Info Drawer (visible when no sub-drawer is open) */}
      <AccountInfoDrawer
        show={showAccountInfoModal && !showAddProjectDrawer && !showEditProjectDrawer && !showProjectDetailsDrawer}
        selectedAccount={selectedAccount}
        pocs={pocs}
        setPocs={setPocs}
        isEditingPoc={isEditingPoc}
        setIsEditingPoc={setIsEditingPoc}
        managerForm={managerForm}
        setManagerForm={setManagerForm}
        isEditingManager={isEditingManager}
        setIsEditingManager={setIsEditingManager}
        users={users}
        drawerProjects={drawerProjects}
        onSavePocs={handleSavePocs}
        onSaveManager={handleSaveManager}
        onEditProject={(project) => { setEditingProject(project); setShowEditProjectDrawer(true); }}
        onClose={() => setShowAccountInfoModal(false)}
        onAddProject={() => {
          setShowAddProjectDrawer(true);
        }}
        onSelectProject={async (project) => {
          setSelectedProject({ ...project, requisitions: [] });
          setShowProjectDetailsDrawer(true);
          try {
            const res = await api.get(`/projects/${project.project_id}/requisitions`);
            const reqs = (res.data.requisitions || []).map(normalizeRequisition);
            setSelectedProject(prev => ({ ...prev, requisitions: reqs }));
            const withConsultants = await Promise.all(
              reqs.map(async (req) => {
                try {
                  const cRes = await api.get(`/requisitions/${req.requisition_id}/consultants`);
                  return { ...req, contractors: cRes.data.consultants || [] };
                } catch { return req; }
              })
            );
            setSelectedProject(prev => ({ ...prev, requisitions: withConsultants }));
          } catch (err) {
            console.error('Failed to load requisitions:', err);
          }
        }}
      />

      {/* Edit Project Drawer */}
      <EditProjectDrawer
        show={showAccountInfoModal && showEditProjectDrawer}
        project={editingProject}
        onSave={handleSaveProject}
        onCancel={() => { setShowEditProjectDrawer(false); setEditingProject(null); }}
        onClose={handleCloseAll}
      />

      {/* Add Project Drawer */}
      <AddProjectDrawer
        show={showAccountInfoModal && showAddProjectDrawer}
        projectForm={projectForm}
        setProjectForm={setProjectForm}
        onAdd={async (newProject) => {
          try {
            const res = await api.post('/projects', {
              account_id:   selectedAccount.account_id,
              project_name: newProject.name,
              status:       newProject.status.toLowerCase(),
              start_date:   projectForm.startDate,
              end_date:     projectForm.endDate,
            });
            const created = res.data;
            const newDrawerProject = {
              project_id:    created.project_id,
              name:          created.project_name,
              status:        created.status,
              stored_status: created.stored_status || created.status,
              start_date:    created.start_date || '',
              end_date:      created.end_date   || '',
              talents:       '0 Requisitions',
              requisitions:  [],
            };
            setDrawerProjects((prev) => {
              const updated = [...prev, newDrawerProject];
              const newAccountStatus = computeAccountStatus(updated);
              const id = selectedAccount.account_id;
              setAccounts(a => a.map(acc => acc.account_id === id ? { ...acc, status: newAccountStatus } : acc));
              setSelectedAccount(prev => ({ ...prev, status: newAccountStatus }));
              return updated;
            });
            setProjectForm({ name: '', startDate: '', endDate: '', status: 'ongoing' });
            setShowAddProjectDrawer(false);
            showSuccess(`Project "${newProject.name}" has been created.`);
          } catch (err) {
            const msg = err.response?.data?.error || 'Failed to create project.';
            throw new Error(msg);
          }
        }}
        onCancel={() => {
          setShowAddProjectDrawer(false);
          setProjectForm({ name: '', startDate: '', endDate: '', status: 'ongoing' });
        }}
        onClose={handleCloseAll}
      />

      {/* Project Details Drawer */}
      <ProjectDetailsDrawer
        show={showAccountInfoModal && showProjectDetailsDrawer}
        selectedProject={selectedProject}
        setSelectedProject={setSelectedProject}
        drawerProjects={drawerProjects}
        setDrawerProjects={setDrawerProjects}
        editingRequisition={editingRequisition}
        setEditingRequisition={setEditingRequisition}
        showEditRequisitionModal={showEditRequisitionModal}
        setShowEditRequisitionModal={setShowEditRequisitionModal}
        onAddRequisition={async (formData) => {
          const res = await api.post('/requisitions', {
            account_id:  selectedAccount.account_id,
            project_id:  selectedProject.project_id,
            role_id:     formData.roleId,
            amount:      formData.quantity,
            status:      formData.status,
            open_date:   formData.openDate,
            fill_date:   formData.fillDate,
            qualified:   formData.qualifiedCandidates,
          });
          return normalizeRequisition({ ...res.data, role_name: formData.role, seniority: formData.seniority ?? res.data.seniority });
        }}
        onBack={() => {
          setShowProjectDetailsDrawer(false);
          setSelectedProject(null);
        }}
        onClose={handleCloseAll}
        onSuccess={showSuccess}
        onProjectDeleted={(newStatus) => {
          const id = selectedAccount.account_id;
          setAccounts(prev => prev.map(a => a.account_id === id ? { ...a, status: newStatus } : a));
          setSelectedAccount(prev => ({ ...prev, status: newStatus }));
        }}
      />

      {/* Edit Requisition Modal */}
      <EditRequisitionModal
        isOpen={showEditRequisitionModal}
        editingRequisition={editingRequisition}
        onSave={async (updatedReq) => {
          try {
            await api.put(`/requisitions/${editingRequisition.requisition_id}`, {
              role_id:   updatedReq.role_id,
              amount:    updatedReq.quantity,
              status:    updatedReq.status,
              open_date: updatedReq.openDate,
              fill_date: updatedReq.fillDate || null,
              qualified: updatedReq.qualifiedCandidates,
            });
            setSelectedProject(prev => ({
              ...prev,
              requisitions: prev.requisitions.map(req =>
                req === editingRequisition ? { ...req, ...updatedReq, seniority: updatedReq.seniority ?? req.seniority } : req
              ),
            }));
            setShowEditRequisitionModal(false);
            setEditingRequisition(null);
            showSuccess(`Requisition has been updated.`);
          } catch (err) {
            console.error('Failed to update requisition:', err);
          }
        }}
        onBack={() => {
          setShowEditRequisitionModal(false);
          setEditingRequisition(null);
        }}
        onCancel={() => {
          setShowEditRequisitionModal(false);
          setEditingRequisition(null);
        }}
        onDelete={async () => {
          try {
            await api.delete(`/requisitions/${editingRequisition.requisition_id}`);
            setSelectedProject(prev => ({
              ...prev,
              requisitions: prev.requisitions.filter(req => req !== editingRequisition),
            }));
            setShowEditRequisitionModal(false);
            setEditingRequisition(null);
            showSuccess(`Requisition has been deleted.`);
          } catch (err) {
            console.error('Failed to delete requisition:', err);
          }
        }}
      />

      {/* ── Edit Account Modal ── */}
      <EditAccountModal
        isOpen={showEditAccountModal}
        account={editingAccount}
        onSave={async (data) => {
          try {
            await api.put(`/accounts/${editingAccount.account_id}`, {
              account_name: data.accountName,
              industry:     data.industry,
              country:      data.location,
            });
            setAccounts((prev) =>
              prev.map((a) =>
                a.account_id === editingAccount.account_id
                  ? { ...a, account_name: data.accountName, industry: data.industry, country: data.location, location: data.location }
                  : a
              )
            );
            setShowEditAccountModal(false);
            setEditingAccount(null);
            showSuccess('Account details updated successfully.');
          } catch (err) {
            console.error('Failed to update account:', err);
          }
        }}
        onClose={() => {
          setShowEditAccountModal(false);
          setEditingAccount(null);
        }}
      />

    </div>
  );
}
