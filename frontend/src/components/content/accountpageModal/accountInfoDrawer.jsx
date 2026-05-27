import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';

const DIAL_CODES = [
  { code: "AF", dial: "+93",  name: "Afghanistan" },
  { code: "AL", dial: "+355", name: "Albania" },
  { code: "DZ", dial: "+213", name: "Algeria" },
  { code: "AR", dial: "+54",  name: "Argentina" },
  { code: "AU", dial: "+61",  name: "Australia" },
  { code: "AT", dial: "+43",  name: "Austria" },
  { code: "BD", dial: "+880", name: "Bangladesh" },
  { code: "BE", dial: "+32",  name: "Belgium" },
  { code: "BR", dial: "+55",  name: "Brazil" },
  { code: "CA", dial: "+1",   name: "Canada" },
  { code: "CL", dial: "+56",  name: "Chile" },
  { code: "CN", dial: "+86",  name: "China" },
  { code: "CO", dial: "+57",  name: "Colombia" },
  { code: "HR", dial: "+385", name: "Croatia" },
  { code: "CZ", dial: "+420", name: "Czech Republic" },
  { code: "DK", dial: "+45",  name: "Denmark" },
  { code: "EG", dial: "+20",  name: "Egypt" },
  { code: "FI", dial: "+358", name: "Finland" },
  { code: "FR", dial: "+33",  name: "France" },
  { code: "DE", dial: "+49",  name: "Germany" },
  { code: "GH", dial: "+233", name: "Ghana" },
  { code: "GR", dial: "+30",  name: "Greece" },
  { code: "HK", dial: "+852", name: "Hong Kong" },
  { code: "HU", dial: "+36",  name: "Hungary" },
  { code: "IN", dial: "+91",  name: "India" },
  { code: "ID", dial: "+62",  name: "Indonesia" },
  { code: "IE", dial: "+353", name: "Ireland" },
  { code: "IL", dial: "+972", name: "Israel" },
  { code: "IT", dial: "+39",  name: "Italy" },
  { code: "JP", dial: "+81",  name: "Japan" },
  { code: "JO", dial: "+962", name: "Jordan" },
  { code: "KE", dial: "+254", name: "Kenya" },
  { code: "KR", dial: "+82",  name: "South Korea" },
  { code: "KW", dial: "+965", name: "Kuwait" },
  { code: "MY", dial: "+60",  name: "Malaysia" },
  { code: "MX", dial: "+52",  name: "Mexico" },
  { code: "NL", dial: "+31",  name: "Netherlands" },
  { code: "NZ", dial: "+64",  name: "New Zealand" },
  { code: "NG", dial: "+234", name: "Nigeria" },
  { code: "NO", dial: "+47",  name: "Norway" },
  { code: "PK", dial: "+92",  name: "Pakistan" },
  { code: "PH", dial: "+63",  name: "Philippines" },
  { code: "PL", dial: "+48",  name: "Poland" },
  { code: "PT", dial: "+351", name: "Portugal" },
  { code: "QA", dial: "+974", name: "Qatar" },
  { code: "RO", dial: "+40",  name: "Romania" },
  { code: "RU", dial: "+7",   name: "Russia" },
  { code: "SA", dial: "+966", name: "Saudi Arabia" },
  { code: "SG", dial: "+65",  name: "Singapore" },
  { code: "ZA", dial: "+27",  name: "South Africa" },
  { code: "ES", dial: "+34",  name: "Spain" },
  { code: "LK", dial: "+94",  name: "Sri Lanka" },
  { code: "SE", dial: "+46",  name: "Sweden" },
  { code: "CH", dial: "+41",  name: "Switzerland" },
  { code: "TW", dial: "+886", name: "Taiwan" },
  { code: "TH", dial: "+66",  name: "Thailand" },
  { code: "TR", dial: "+90",  name: "Turkey" },
  { code: "UA", dial: "+380", name: "Ukraine" },
  { code: "AE", dial: "+971", name: "United Arab Emirates" },
  { code: "GB", dial: "+44",  name: "United Kingdom" },
  { code: "US", dial: "+1",   name: "United States" },
  { code: "VN", dial: "+84",  name: "Vietnam" },
  { code: "ZM", dial: "+260", name: "Zambia" },
  { code: "ZW", dial: "+263", name: "Zimbabwe" },
];

function PhoneInput({ countryCode, phone, onCodeChange, onPhoneChange }) {
  const [open, setOpen]     = useState(false);
  const [search, setSearch] = useState("");
  const wrapRef             = useRef(null);
  const searchRef           = useRef(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return DIAL_CODES;
    return DIAL_CODES.filter(
      (d) => d.name.toLowerCase().includes(q) || d.dial.includes(q) || d.code.toLowerCase().includes(q)
    );
  }, [search]);

  useEffect(() => {
    const handler = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", handler);
    return () => document.removeEventListener("pointerdown", handler);
  }, []);

  useEffect(() => {
    if (open) { setSearch(""); setTimeout(() => searchRef.current?.focus(), 50); }
  }, [open]);

  const selected = DIAL_CODES.find((d) => d.dial === countryCode) || DIAL_CODES.find((d) => d.code === "US");

  return (
    <div className="relative flex h-11 rounded-xl border border-slate-200 overflow-visible focus-within:ring-2 focus-within:ring-navy/20 bg-slate-50" ref={wrapRef}>
      <button type="button" onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 px-3 border-r border-slate-200 font-bold text-navy hover:bg-slate-100 transition-colors rounded-l-xl flex-shrink-0 min-w-[80px]">
        <span className="text-lg leading-none">
          {selected?.code.split("").map((c) => String.fromCodePoint(0x1F1E6 + c.charCodeAt(0) - 65)).join("")}
        </span>
        <span className="text-[13px] font-extrabold text-slate-500">{selected?.dial}</span>
        <svg width="12" height="12" viewBox="0 0 16 16" fill="none" className={`transition-transform flex-shrink-0 ${open ? "rotate-180" : ""}`}>
          <path d="M4 6l4 4 4-4" stroke="#6b7280" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <input type="tel" value={phone}
        onChange={(e) => onPhoneChange(e.target.value.replace(/\D/g, ''))}
        placeholder="(201) 555-0123"
        className="flex-1 min-w-0 px-3 text-base font-semibold text-navy placeholder:text-slate-300 bg-transparent focus:outline-none rounded-r-xl" />
      {open && (
        <div className="absolute top-[calc(100%+6px)] left-0 z-[300] w-[300px] bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden">
          <div className="p-2 border-b border-slate-100">
            <div className="flex items-center gap-2 px-3 h-9 rounded-lg bg-slate-50 border border-slate-200">
              <svg width="13" height="13" viewBox="0 0 18 18" fill="none"><circle cx="8" cy="8" r="6" stroke="#6b7280" strokeWidth="1.8"/><path d="M13 13l3 3" stroke="#6b7280" strokeWidth="1.8" strokeLinecap="round"/></svg>
              <input ref={searchRef} type="text" value={search} onChange={(e) => setSearch(e.target.value)}
                placeholder="Search country..."
                className="flex-1 text-sm font-semibold text-navy placeholder:text-slate-400 bg-transparent focus:outline-none" />
            </div>
          </div>
          <div className="max-h-48 overflow-y-auto">
            {filtered.length > 0 ? filtered.map((d) => (
              <button key={d.code} type="button" onMouseDown={(e) => e.preventDefault()}
                onClick={() => { onCodeChange(d.dial); setOpen(false); }}
                className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm font-semibold text-left transition-colors ${d.dial === countryCode ? "bg-navy/5 text-navy" : "text-navy hover:bg-slate-50"}`}>
                <span className="text-lg leading-none flex-shrink-0">
                  {d.code.split("").map((c) => String.fromCodePoint(0x1F1E6 + c.charCodeAt(0) - 65)).join("")}
                </span>
                <span className="flex-1 truncate">{d.name}</span>
                <span className="text-slate-400 font-extrabold flex-shrink-0">{d.dial}</span>
              </button>
            )) : <p className="px-4 py-3 text-sm text-slate-400 font-semibold">No results.</p>}
          </div>
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   Platform icon helper
───────────────────────────────────────────────────────────── */
function PlatformBadge({ platform }) {
  const map = {
    Mobile:   { bg: 'bg-slate-100',   text: 'text-slate-600'   },
    Viber:    { bg: 'bg-violet-50',   text: 'text-violet-600'  },
    WhatsApp: { bg: 'bg-emerald-50',  text: 'text-emerald-600' },
    Others:   { bg: 'bg-amber-50',    text: 'text-amber-600'   },
  };
  const { bg, text } = map[platform] || map.Others;
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide ${bg} ${text}`}>
      {platform}
    </span>
  );
}

/* ─────────────────────────────────────────────────────────────
   ManagerCombobox
───────────────────────────────────────────────────────────── */
function ManagerCombobox({ value, onChange, managers = [] }) {
  const [open, setOpen]           = useState(false);
  const [query, setQuery]         = useState(value || '');
  const [activeIdx, setActiveIdx] = useState(-1);
  const containerRef = useRef(null);
  const listRef      = useRef(null);

  useEffect(() => { setQuery(value || ''); }, [value]);

  useEffect(() => {
    const handler = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false); setActiveIdx(-1);
      }
    };
    document.addEventListener('pointerdown', handler);
    return () => document.removeEventListener('pointerdown', handler);
  }, []);

  const openList = useCallback(() => { setOpen(true); setActiveIdx(-1); }, []);

  const select = useCallback((name) => {
    setQuery(name); onChange(name); setOpen(false); setActiveIdx(-1);
  }, [onChange]);

  return (
    <div ref={containerRef} className="relative">
      <div className={`flex items-center h-11 rounded-xl border gap-2 px-4 transition-all cursor-pointer ${
        open ? 'border-navy/40 ring-2 ring-navy/10' : 'border-slate-200 bg-slate-50 hover:border-slate-300'
      }`}
        onPointerDown={(e) => { e.preventDefault(); if (open) setOpen(false); else openList(); }}>
        <span className={`flex-1 min-w-0 text-base font-semibold select-none truncate ${query ? 'text-navy' : 'text-slate-300'}`}>
          {query || 'Select manager…'}
        </span>
        {query && (
          <button type="button" tabIndex={-1}
            onPointerDown={(e) => { e.stopPropagation(); e.preventDefault(); setQuery(''); onChange(''); }}
            className="flex-shrink-0 text-slate-300 hover:text-slate-400 transition-colors">
            <svg width="13" height="13" viewBox="0 0 14 14" fill="none"><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>
          </button>
        )}
        <span className="flex-shrink-0 text-slate-300"
          style={{ transform: open ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.15s', display: 'inline-flex' }}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </span>
      </div>

      {open && (
        <ul ref={listRef} role="listbox"
          className="absolute z-[200] mt-1.5 w-full bg-white border border-slate-100 rounded-xl shadow-2xl overflow-auto"
          style={{ maxHeight: '12rem' }}>
          {managers.length > 0 ? managers.map((name, idx) => {
            const isActive = idx === activeIdx; const isSelected = query === name;
            return (
              <li key={name} role="option" aria-selected={isSelected}
                onPointerDown={(e) => { e.preventDefault(); select(name); }}
                className={`flex items-center gap-2.5 px-4 py-2.5 text-sm font-semibold cursor-pointer select-none transition-colors ${
                  isActive || isSelected ? 'bg-navy/5 text-navy' : 'text-navy hover:bg-slate-50'
                }`}>
                <span className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center text-[10px] font-extrabold text-navy flex-shrink-0">{name.charAt(0)}</span>
                {name}
                {isSelected && (
                  <svg className="ml-auto flex-shrink-0 text-navy" width="13" height="13" viewBox="0 0 14 14" fill="none"><path d="M2 7l4 4 6-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
                )}
              </li>
            );
          }) : (
            <li className="px-4 py-3 text-sm text-slate-400 font-semibold select-none">No managers available.</li>
          )}
        </ul>
      )}
    </div>
  );
}


/* ─────────────────────────────────────────────────────────────
   AccountInfoDrawer
───────────────────────────────────────────────────────────── */
export default function AccountInfoDrawer({
  show,
  selectedAccount,
  /* POC — now an array */
  pocs,
  setPocs,
  isEditingPoc,
  setIsEditingPoc,
  /* Account Manager */
  managerForm,
  setManagerForm,
  isEditingManager,
  setIsEditingManager,
  /* Users list for manager lookup */
  users,
  /* Projects */
  drawerProjects,
  onClose,
  onAddProject,
  onSelectProject,
  onEditProject,
  onSavePocs,
  onSaveManager,
}) {
  const [deletedIds, setDeletedIds]       = useState([]);
  const [saveAttempted, setSaveAttempted] = useState(false);

  // NEW: track which single POC index is currently being edited (null = none)
  const [editingPocIdx, setEditingPocIdx] = useState(null);
  // NEW: per-card save-attempted flag (array of booleans)
  const [pocSaveAttempted, setPocSaveAttempted] = useState([]);
  // NEW: success toast message
  const [pocSuccessMsg, setPocSuccessMsg] = useState('');
  // NEW: manager success toast message
  const [managerSuccessMsg, setManagerSuccessMsg] = useState('');
  // NEW: tracks whether user attempted to save manager with empty field
  const [managerSaveAttempted, setManagerSaveAttempted] = useState(false);

  useEffect(() => {
    setDeletedIds([]);
    setSaveAttempted(false);
    setEditingPocIdx(null);
    setPocSaveAttempted([]);
    setPocSuccessMsg('');
    setManagerSuccessMsg('');
    setManagerSaveAttempted(false);
  }, [selectedAccount?.account_id]);

  useEffect(() => {
    if (!show) {
      setManagerSuccessMsg('');
      setPocSuccessMsg('');
    }
  }, [show]);

  if (!show || !selectedAccount) return null;

  const assignedUser  = (users || []).find(u => u.user_id === selectedAccount.user_id);
  const displayManager = managerForm?.name || assignedUser?.user_name || null;

  const displayPocs = pocs || [];

  const updatePoc = (idx, field, value) => {
    setPocs((prev) => prev.map((p, i) => i === idx ? { ...p, [field]: value } : p));
  };

  // NEW: validate a single POC card (name, position, email required)
  const isPocValid = (poc) =>
    poc.name.trim() !== '' &&
    poc.position.trim() !== '' &&
    poc.email.trim() !== '' &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(poc.email.trim());

  // NEW: save handler for a single POC card
  const handleSaveSinglePoc = (idx) => {
    const updated = [...pocSaveAttempted];
    updated[idx] = true;
    setPocSaveAttempted(updated);

    if (!isPocValid(pocs[idx])) return;

    if (onSavePocs) onSavePocs(pocs, deletedIds);
    setDeletedIds([]);
    setSaveAttempted(false);
    setPocSaveAttempted([]);
    setEditingPocIdx(null);
    setIsEditingPoc(false);
    setPocSuccessMsg('POC updated successfully.');
    setTimeout(() => setPocSuccessMsg(''), 3000);
  };

  // NEW: save handler for a newly added POC card
  const handleSaveNewPoc = (idx) => {
    const updated = [...pocSaveAttempted];
    updated[idx] = true;
    setPocSaveAttempted(updated);

    if (!isPocValid(pocs[idx])) return;

    if (onSavePocs) onSavePocs(pocs, deletedIds);
    setDeletedIds([]);
    setSaveAttempted(false);
    setPocSaveAttempted([]);
    setEditingPocIdx(null);
    setIsEditingPoc(false);
    setPocSuccessMsg('POC added successfully.');
    setTimeout(() => setPocSuccessMsg(''), 3000);
  };

  return (
    <>
      <div className="fixed inset-0 bg-black/30 backdrop-blur-[1px] z-[90]" onClick={onClose} />
      <aside className="fixed top-0 right-0 h-full w-full max-w-[640px] bg-white shadow-2xl z-[100] border-l border-navy/10 flex flex-col">

        {/* ── Header ── */}
        <div className="bg-gradient-to-r from-[#13123F] to-[#0D1046] text-white px-6 py-5 flex items-start justify-between flex-shrink-0">
          <div>
            <h2 className="text-3xl font-extrabold uppercase tracking-wide">{selectedAccount.account_name}</h2>
            <p className="text-xs uppercase tracking-[0.2em] text-white/80 font-semibold mt-1">Account Profile</p>
          </div>
          <button onClick={onClose} className="text-white/70 hover:text-white text-3xl leading-none" aria-label="Close drawer">×</button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">

          {/* ── Stats ── */}
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: 'Industry', value: selectedAccount.industry },
              { label: 'Location',  value: selectedAccount.country  },
              { label: 'Status',   value: selectedAccount.status, className: selectedAccount.status === 'active' ? 'text-emerald-600' : 'text-slate-500' },
            ].map(({ label, value, className }) => (
              <div key={label} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                <p className="text-[11px] uppercase tracking-[0.2em] text-gray-500 font-bold">{label}</p>
                <p className={`text-base font-extrabold mt-1 uppercase ${className || 'text-navy'}`}>{value || 'N/A'}</p>
              </div>
            ))}
          </div>

          {/* ── Points of Contact ── */}
          <section>
            {/* Section header — REMOVED "Edit POC" button, kept only "+ Add POC" */}
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-1.5">
                <h3 className="text-sm font-extrabold uppercase tracking-[0.2em] text-[#0D1046]">Client Point of Contact</h3>
              </div>
              {/* NEW: "+ Add POC" always visible; clicking adds a new blank card in edit mode */}
              <button type="button"
                onClick={() => {
                  const newIdx = pocs.length;
                  setPocs((prev) => [...prev, {
                    id: Date.now(),
                    name: '', position: '', email: '',
                    countryCode: '+1', phone: '', platform: '',
                  }]);
                  setEditingPocIdx(newIdx);
                  setIsEditingPoc(true);
                }}
                className="text-red-600 text-sm font-extrabold uppercase tracking-wide flex items-center gap-1">
                <svg width="12" height="12" viewBox="0 0 14 14" fill="none">
                  <path d="M7 1v12M1 7h12" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                </svg>
                Add POC
              </button>
            </div>

            {/* NEW: success toast */}
            {pocSuccessMsg && (
              <div className="mb-3 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm font-bold">
                <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
                  <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5"/>
                  <path d="M5 8l2.5 2.5L11 5.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                {pocSuccessMsg}
              </div>
            )}

            {/* NEW: Per-card display/edit rendering — replaces the old isEditingPoc block split */}
            <div className="space-y-3">
              {displayPocs.map((poc, idx) => {
                const isThisCardEditing = editingPocIdx === idx;
                const attempted = pocSaveAttempted[idx] || false;

                /* ── EDIT MODE for this card ── */
                if (isThisCardEditing) {
                  return (
                    <div key={poc.id ?? idx} className="rounded-xl border border-slate-200 p-5 bg-white space-y-4 relative">

                      {/* Remove button — not shown on the first POC */}
                      {idx > 0 && (
                        <button type="button"
                          onClick={() => {
                            if (poc.contact_id) setDeletedIds((prev) => [...prev, poc.contact_id]);
                            setPocs((prev) => prev.filter((_, i) => i !== idx));
                            setEditingPocIdx(null);
                            setIsEditingPoc(false);
                          }}
                          className="absolute top-4 right-4 w-7 h-7 rounded-full bg-red-50 hover:bg-red-100 text-red-400 hover:text-red-600 flex items-center justify-center transition-colors"
                          title="Remove this POC">
                          <svg width="11" height="11" viewBox="0 0 14 14" fill="none">
                            <path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
                          </svg>
                        </button>
                      )}

                      {/* Name + Position */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block mb-2 text-[12px] font-extrabold uppercase tracking-[0.15em] text-gray-500">Name *</label>
                          <input type="text" value={poc.name}
                            onChange={(e) => updatePoc(idx, 'name', e.target.value)}
                            className={`w-full h-11 rounded-xl border px-4 text-base font-semibold text-navy bg-slate-50 focus:outline-none focus:ring-2 focus:ring-navy/20 ${
                              attempted && !poc.name.trim() ? 'border-red-400 bg-red-50/30' : 'border-slate-200'
                            }`} />
                          {attempted && !poc.name.trim() && (
                            <p className="mt-1 text-[11px] font-bold text-red-500 uppercase tracking-wide">Name is required</p>
                          )}
                        </div>
                        <div>
                          <label className="block mb-2 text-[12px] font-extrabold uppercase tracking-[0.15em] text-gray-500">Position *</label>
                          <input type="text" value={poc.position}
                            onChange={(e) => updatePoc(idx, 'position', e.target.value)}
                            className={`w-full h-11 rounded-xl border px-4 text-base font-semibold text-navy bg-slate-50 focus:outline-none focus:ring-2 focus:ring-navy/20 ${
                              attempted && !poc.position.trim() ? 'border-red-400 bg-red-50/30' : 'border-slate-200'
                            }`} />
                          {attempted && !poc.position.trim() && (
                            <p className="mt-1 text-[11px] font-bold text-red-500 uppercase tracking-wide">Position is required</p>
                          )}
                        </div>
                      </div>

                      {/* Email */}
                      <div>
                        <label className="block mb-2 text-[12px] font-extrabold uppercase tracking-[0.15em] text-gray-500">Email Address *</label>
                        <input type="email" value={poc.email}
                          onChange={(e) => updatePoc(idx, 'email', e.target.value)}
                          className={`w-full h-11 rounded-xl border px-4 text-base font-semibold text-navy bg-slate-50 focus:outline-none focus:ring-2 focus:ring-navy/20 ${
                            (attempted && !poc.email.trim()) || (poc.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(poc.email))
                              ? 'border-red-400 bg-red-50/30'
                              : 'border-slate-200'
                          }`} />
                        {attempted && !poc.email.trim() && (
                          <p className="mt-1 text-[11px] font-bold text-red-500 uppercase tracking-wide">Email is required</p>
                        )}
                        {poc.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(poc.email) && (
                          <p className="mt-1 text-[11px] font-bold text-red-500 uppercase tracking-wide">Invalid email</p>
                        )}
                      </div>

                      {/* Phone */}
                      <div>
                        <label className="block mb-2 text-[12px] font-extrabold uppercase tracking-[0.15em] text-gray-500">Mobile Phone</label>
                        <PhoneInput
                          countryCode={poc.countryCode}
                          phone={poc.phone}
                          onCodeChange={(v) => updatePoc(idx, 'countryCode', v)}
                          onPhoneChange={(v) => updatePoc(idx, 'phone', v)}
                        />
                      </div>

                      {/* Platform */}
                      <div>
                        <label className="block mb-2 text-[12px] font-extrabold uppercase tracking-[0.15em] text-gray-500">Platform</label>
                        <input type="text" value={poc.platform}
                          onChange={(e) => updatePoc(idx, 'platform', e.target.value)}
                          placeholder="e.g. WhatsApp, Viber, Mobile"
                          className="w-full h-11 rounded-xl border border-slate-200 px-4 text-base font-semibold text-navy bg-slate-50 focus:outline-none focus:ring-2 focus:ring-navy/20" />
                      </div>

                      {/* Footer: Cancel + Save Changes */}
                      <div className="flex items-center justify-end gap-3 pt-1">
                        <button type="button"
                          onClick={() => {
                            // If this was a newly added (unsaved) POC, remove it on cancel
                            if (!poc.contact_id && !poc.poc_id) {
                              setPocs((prev) => prev.filter((_, i) => i !== idx));
                            }
                            setEditingPocIdx(null);
                            setIsEditingPoc(false);
                            setPocSaveAttempted([]);
                          }}
                          className="px-4 py-2 rounded-xl bg-slate-100 text-slate-500 text-sm font-extrabold uppercase tracking-wide hover:bg-slate-200 transition-colors">
                          Cancel
                        </button>
                        <button type="button"
                          onClick={() => {
                            // Distinguish new vs existing POC by presence of a persisted id
                            const isNew = !poc.contact_id && !poc.poc_id;
                            if (isNew) handleSaveNewPoc(idx);
                            else handleSaveSinglePoc(idx);
                          }}
                          className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-extrabold uppercase tracking-wide transition-colors">
                          Save Changes
                        </button>
                      </div>
                    </div>
                  );
                }

                /* ── DISPLAY MODE for this card ── */
                return (
                  <div key={idx} className="rounded-xl border border-slate-100 px-4 py-3 flex items-center gap-3">

                    {/* Avatar */}
                    <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-navy font-extrabold text-base flex-shrink-0">
                      {(poc.name || '?').charAt(0).toUpperCase()}
                    </div>

                    {/* Name + position — left */}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-extrabold text-navy leading-tight truncate">{poc.name || '—'}</p>
                      <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400 mt-0.5">{poc.position || '—'}</p>
                    </div>

                    {/* Email · phone · platform — right */}
                    <div className="text-right flex-shrink-0 max-w-[52%]">
                      {poc.email && (
                        <p className="text-xs font-semibold text-navy leading-snug truncate">{poc.email}</p>
                      )}
                      {poc.phone && (
                        <p className="text-xs font-semibold text-gray-500 mt-0.5">
                          {poc.countryCode}&nbsp;{poc.phone}
                        </p>
                      )}
                      {poc.platform && (
                        <div className="mt-1 flex justify-end">
                          <PlatformBadge platform={poc.platform} />
                        </div>
                      )}
                    </div>

                    {/* NEW: per-card edit icon — clicking opens only this card in edit mode */}
                    <button type="button"
                      onClick={() => {
                        setEditingPocIdx(idx);
                        setIsEditingPoc(true);
                        setPocSaveAttempted([]);
                      }}
                      title="Edit this POC"
                      className="ml-2 w-8 h-8 flex-shrink-0 rounded-lg flex items-center justify-center text-slate-300 hover:text-navy hover:bg-slate-50 transition-colors">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
                        <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
                      </svg>
                    </button>

                  </div>
                );
              })}
            </div>
          </section>

          {/* ──  Account Manager ── */}
          <section>
            {/* Header — "Edit Manager" button removed; edit icon lives inside the card instead */}
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-extrabold uppercase tracking-[0.2em] text-[#0D1046]"> Account Manager</h3>
            </div>

            {/* Success toast — mirrors pocSuccessMsg pattern */}
            {managerSuccessMsg && (
              <div className="mb-3 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm font-bold">
                <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
                  <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5"/>
                  <path d="M5 8l2.5 2.5L11 5.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                {managerSuccessMsg}
              </div>
            )}

            {isEditingManager ? (
              <div className="rounded-xl border border-slate-100 p-5 bg-white space-y-4">
                <div>
                  <label className="block mb-2 text-[12px] font-extrabold uppercase tracking-[0.15em] text-gray-500"> Account Manager</label>
                  <ManagerCombobox value={managerForm?.name || ''} onChange={(val) => { setManagerForm((p) => ({ ...p, name: val })); }} managers={(users || []).map(u => u.user_name)} />
                </div>
                <div className="flex items-center justify-end gap-3">
                  <button type="button"
                    onClick={() => { setManagerForm({ name: assignedUser?.user_name || '' }); setIsEditingManager(false); setManagerSaveAttempted(false); }}
                    className="px-4 py-2 rounded-xl bg-slate-100 text-slate-500 text-sm font-extrabold uppercase tracking-wide hover:bg-slate-200 transition-colors">Cancel</button>
                  <button type="button"
                    onClick={() => {
                      if (onSaveManager) onSaveManager(managerForm?.name || '');
                      setIsEditingManager(false);
                      setManagerSuccessMsg('Account Manager updated successfully.');
                      setTimeout(() => setManagerSuccessMsg(''), 3000);
                    }}
                    className="px-5 py-2 rounded-xl text-white text-sm font-extrabold uppercase tracking-wide transition-colors bg-red-600 hover:bg-red-700">
                    Save Changes
                  </button>
                </div>
              </div>
            ) : (
              /* Display card — edit icon placed beside the manager name */
              <div className="rounded-xl border border-slate-100 p-4 flex items-center gap-4">
                <div className="w-11 h-11 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 flex-shrink-0">
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5.121 17.804A9 9 0 1118.88 17.8M15 11a3 3 0 11-6 0 3 3 0 016 0z"/>
                  </svg>
                </div>
                <div className="flex-1 min-w-0">
                  {displayManager ? (
                    <p className="text-xl font-extrabold text-navy truncate">{displayManager}</p>
                  ) : (
                    <>
                      <p className="text-base font-bold text-slate-400 italic">No manager assigned</p>
                      <p className="text-xs font-bold uppercase tracking-wide text-slate-300">Account Manager</p>
                    </>
                  )}
                </div>
                {/* Edit icon — triggers inline edit mode, mirrors per-POC edit icon pattern */}
                <button type="button"
                  onClick={() => setIsEditingManager(true)}
                  title="Edit account manager"
                  className="ml-auto w-8 h-8 flex-shrink-0 rounded-lg flex items-center justify-center text-slate-300 hover:text-navy hover:bg-slate-50 transition-colors">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
                    <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
                  </svg>
                </button>
              </div>
            )}
          </section>

          {/* ── Existing Projects ── */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-extrabold uppercase tracking-[0.2em] text-[#0D1046]">Existing Projects</h3>
              <button type="button" onClick={onAddProject}
                className="text-red-600 text-sm font-extrabold uppercase tracking-wide">+ Add Project</button>
            </div>
            <div className="space-y-3">
              {drawerProjects.map((project, idx) => (
                <div key={`${project.name}-${idx}`} className="w-full rounded-xl border border-slate-100 hover:border-red-300 p-4 flex items-center justify-between transition-colors group">
                  <button type="button" onClick={() => onSelectProject(project)} className="flex-1 flex items-center justify-between text-left min-w-0">
                    <div className="min-w-0">
                      <p className="text-xl font-extrabold text-navy uppercase">{project.name}</p>
                      <p className="text-sm font-bold uppercase tracking-wide text-slate-400">{project.talents}</p>
                    </div>
                    <div className="flex items-center gap-3 ml-3">
                      <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
                      project.status === 'ongoing'   ? 'bg-emerald-100 text-emerald-700' :
                      project.status === 'on hold'   ? 'bg-amber-100 text-amber-700' :
                      project.status === 'cancelled' ? 'bg-red-100 text-red-600' :
                      project.status === 'completed' ? 'bg-blue-100 text-blue-700' :
                                                       'bg-slate-100 text-slate-500'
                    }`}>{project.status}</span>
                      <span className="text-slate-300 group-hover:text-red-500 text-xl leading-none">›</span>
                    </div>
                  </button>
                  <button type="button" onClick={() => onEditProject && onEditProject(project)}
                    title="Edit project"
                    className="ml-3 w-8 h-8 flex-shrink-0 rounded-lg flex items-center justify-center text-slate-300 hover:text-navy hover:bg-slate-50 transition-colors">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
                      <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          </section>

        </div>
      </aside>
    </>
  );
}
