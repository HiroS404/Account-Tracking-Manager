import React, { useEffect, useMemo, useRef, useState } from "react";

/* ── country dial codes ────────────────────────────────────── */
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


/* ── blank POC factory ── */
const blankPoc = () => ({
  id:          Date.now() + Math.random(),
  name:        "",
  position:    "",
  email:       "",
  countryCode: "+1",
  phone:       "",
  platform:    "",
});

/* ─────────────────────────────────────────────────────────────
   FieldError
───────────────────────────────────────────────────────────── */
function FieldError({ msg }) {
  if (!msg) return null;
  return (
    <p className="mt-1.5 flex items-center gap-1 text-[11px] font-bold text-red-500 uppercase tracking-wide">
      <svg width="11" height="11" viewBox="0 0 12 12" fill="none">
        <circle cx="6" cy="6" r="5" stroke="currentColor" strokeWidth="1.5" />
        <path d="M6 3.5v3M6 8.5v.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
      {msg}
    </p>
  );
}

function Field({ label, children, error }) {
  return (
    <div className="block">
      <span className="block mb-2 text-[13px] font-extrabold uppercase tracking-wide  text-gray-500">
        {label}
      </span>
      {children}
      <FieldError msg={error} />
    </div>
  );
}

const inputCls = (hasError) =>
  `w-full h-12 rounded-xl border px-4 text-[18px] font-semibold text-[#0D1046] placeholder:text-slate-300 focus:outline-none focus:ring-2 transition-all ${
    hasError
      ? "border-red-400 bg-red-50/30 focus:ring-red-200"
      : "border-slate-200 focus:ring-[#0D1046]/20"
  }`;

/* ─────────────────────────────────────────────────────────────
   PhoneInput  —  country-code picker + number field
───────────────────────────────────────────────────────────── */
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

  /* Close on outside click */
  useEffect(() => {
    const handler = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", handler);
    return () => document.removeEventListener("pointerdown", handler);
  }, []);

  /* Focus search when dropdown opens */
  useEffect(() => {
    if (open) { setSearch(""); setTimeout(() => searchRef.current?.focus(), 50); }
  }, [open]);

  const selected = DIAL_CODES.find((d) => d.dial === countryCode) || DIAL_CODES.find((d) => d.code === "US");

  return (
    <div className="relative flex h-12 rounded-xl border border-slate-200 overflow-visible focus-within:ring-2 focus-within:ring-[#0D1046]/20 transition-all" ref={wrapRef}>

      {/* Code picker trigger */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 px-3 border-r border-slate-200 text-[15px] font-bold text-[#0D1046] hover:bg-slate-50 transition-colors rounded-l-xl flex-shrink-0 min-w-[80px]"
      >
        <span className="text-lg leading-none">{/* flag emoji via regional indicators */}
          {selected?.code.split("").map((c) =>
            String.fromCodePoint(0x1F1E6 + c.charCodeAt(0) - 65)
          ).join("")}
        </span>
        <span className="text-[13px] font-extrabold text-slate-500">{selected?.dial}</span>
        <svg width="12" height="12" viewBox="0 0 16 16" fill="none" className={`transition-transform flex-shrink-0 ${open ? "rotate-180" : ""}`}>
          <path d="M4 6l4 4 4-4" stroke="#94a3b8" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {/* Number input */}
      <input
        type="tel"
        value={phone}
        onChange={(e) => onPhoneChange(e.target.value.replace(/\D/g, ''))}
        placeholder="(201) 555-0123"
        className="flex-1 min-w-0 px-3 text-[16px] font-semibold text-[#0D1046] placeholder:text-slate-300 bg-transparent focus:outline-none rounded-r-xl"
      />

      {/* Dropdown */}
      {open && (
        <div className="absolute top-[calc(100%+6px)] left-0 z-[300] w-[300px] bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden">
          {/* Search */}
          <div className="p-2 border-b border-slate-100">
            <div className="flex items-center gap-2 px-3 h-9 rounded-lg bg-slate-50 border border-slate-200">
              <svg width="13" height="13" viewBox="0 0 18 18" fill="none"><circle cx="8" cy="8" r="6" stroke="#94a3b8" strokeWidth="1.8"/><path d="M13 13l3 3" stroke="#94a3b8" strokeWidth="1.8" strokeLinecap="round"/></svg>
              <input
                ref={searchRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search country..."
                className="flex-1 text-sm font-semibold text-[#0D1046] placeholder:text-slate-400 bg-transparent focus:outline-none"
              />
            </div>
          </div>
          <div className="max-h-48 overflow-y-auto">
            {filtered.length > 0 ? filtered.map((d) => (
              <button key={d.code} type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => { onCodeChange(d.dial); setOpen(false); }}
                className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm font-semibold text-left transition-colors ${
                  d.dial === countryCode ? "bg-[#0D1046]/5 text-[#0D1046]" : "text-[#0D1046] hover:bg-slate-50"
                }`}
              >
                <span className="text-lg leading-none flex-shrink-0">
                  {d.code.split("").map((c) => String.fromCodePoint(0x1F1E6 + c.charCodeAt(0) - 65)).join("")}
                </span>
                <span className="flex-1 truncate">{d.name}</span>
                <span className="text-slate-400 font-extrabold flex-shrink-0">{d.dial}</span>
              </button>
            )) : (
              <p className="px-4 py-3 text-sm text-slate-400 font-semibold">No results.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}


/* ─────────────────────────────────────────────────────────────
   SearchableSelect
───────────────────────────────────────────────────────────── */
function SearchableSelect({ label, value, options, placeholder, required = false, onChange, onBlur, hasError = false, error }) {
  const [isOpen, setIsOpen]       = useState(false);
  const [query, setQuery]         = useState("");
  const [openUpward, setOpenUpward] = useState(false);
  const wrapperRef = useRef(null);

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => o.toLowerCase().includes(q));
  }, [options, query]);

  const displayValue = isOpen ? query : value;

  useEffect(() => {
    if (!isOpen || !wrapperRef.current) return;
    const rect = wrapperRef.current.getBoundingClientRect();
    setOpenUpward(window.innerHeight - rect.bottom < 240 && rect.top > window.innerHeight - rect.bottom);
  }, [isOpen, filteredOptions.length]);

  const handleBlur = () => {
    setTimeout(() => {
      if (!wrapperRef.current?.contains(document.activeElement)) {
        setIsOpen(false); setQuery(value || "");
        if (onBlur) onBlur();
      }
    }, 120);
  };

  const triggerCls = `w-full h-12 rounded-xl border pl-4 pr-12 text-[18px] font-semibold text-[#0D1046] placeholder:text-slate-300 focus:outline-none focus:ring-2 transition-all ${
    isOpen ? "border-[#0D1046]/40 ring-2 ring-[#0D1046]/20"
    : hasError ? "border-red-400 bg-red-50/30 focus:ring-red-200"
    : "border-slate-200 focus:ring-[#0D1046]/20"
  }`;

  return (
    <Field label={label} error={error}>
      <div className="relative" ref={wrapperRef} onBlur={handleBlur}>
        <input value={displayValue}
          onFocus={() => { setIsOpen(true); setQuery(value || ""); }}
          onChange={(e) => { setQuery(e.target.value); setIsOpen(true); onChange(e.target.value); }}
          placeholder={placeholder} className={triggerCls} required={required} />
        <button type="button" onMouseDown={(e) => e.preventDefault()}
          onClick={() => { if (!isOpen) { setIsOpen(true); setQuery(value || ""); } else setIsOpen(false); }}
          className="absolute inset-y-0 right-0 flex items-center justify-center w-12 text-slate-500 hover:text-[#0D1046]">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className={`w-5 h-5 transition-transform ${isOpen ? "rotate-180" : ""}`}>
            <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.51a.75.75 0 01-1.08 0l-4.25-4.51a.75.75 0 01.02-1.06z" clipRule="evenodd" />
          </svg>
        </button>
        {isOpen && (
          <div className={`absolute z-[200] w-full max-h-44 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl ${openUpward ? "bottom-[calc(100%+8px)]" : "top-[calc(100%+8px)]"}`}>
            {filteredOptions.length > 0
              ? filteredOptions.map((o) => (
                  <button key={o} type="button" onMouseDown={(e) => e.preventDefault()}
                    onClick={() => { onChange(o); setQuery(o); setIsOpen(false); }}
                    className={`w-full text-left px-4 py-2.5 text-sm font-semibold transition-colors ${o === value ? "bg-[#0D1046]/5 text-[#0D1046]" : "text-[#0D1046] hover:bg-slate-100"}`}>
                    {o}
                  </button>
                ))
              : <div className="px-4 py-3 text-sm text-slate-500">No matching results</div>
            }
          </div>
        )}
      </div>
    </Field>
  );
}

/* ─────────────────────────────────────────────────────────────
   Validation
───────────────────────────────────────────────────────────── */
function validate(formData, pocs, countries) {
  const errors = {};
  if (!formData.accountName.trim())  errors.accountName  = "Account name is required.";
  if (!formData.industry.trim())     errors.industry     = "Industry is required.";
  if (!formData.location.trim()) {
    errors.location = "Location is required.";
  } else if (!countries.includes(formData.location.trim())) {
    // Rejects abbreviations (e.g. "PH") or any value not in the full country list
    errors.location = "Please enter the full location name.";
  }
  // NEW: account manager is required
  if (!formData.accountManager.trim()) errors.accountManager = "Account Manager is required.";

  // Per-POC validation - name, position, email now required
  const pocErrors = pocs.map((poc) => {
    const e = {};
    if (!poc.name.trim())          e.name     = "Name is required.";
    if (!poc.position.trim())      e.position = "Position is required.";
    if (!poc.email.trim())          e.email    = "Email is required.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(poc.email.trim()))
      e.email = "Invalid email format.";
    return e;
  });
  const anyPocError = pocErrors.some((e) => Object.keys(e).length > 0);
  if (anyPocError) errors._pocs = pocErrors;

  return errors;
}

/* ─────────────────────────────────────────────────────────────
   CreateAccountModal
───────────────────────────────────────────────────────────── */
export default function CreateAccountModal({ isOpen, onClose, onCreate, users = [] }) {
  const [formData, setFormData] = useState({
    accountName: "", industry: "", location: "", status: "active", accountManager: "", userId: null,
  });
  const [pocs, setPocs]         = useState([blankPoc()]);
  const [touched, setTouched]   = useState({});
  const [pocTouched, setPocTouched] = useState([{}]);
  const [submitError, setSubmitError] = useState(null);

  useEffect(() => {
    if (isOpen) {
      setFormData({ accountName: "", industry: "", location: "", status: "active", accountManager: "", userId: null });
      setPocs([blankPoc()]);
      setTouched({});
      setPocTouched([{}]);
      setSubmitError(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  /* ── form helpers ── */
  const handleChange = (field, value) => {
    if (field === "accountManager") {
      const user = users.find(u => u.user_name === value);
      setFormData((p) => ({ ...p, accountManager: value, userId: user ? user.user_id : null }));
    } else {
      setFormData((p) => ({ ...p, [field]: value }));
    }
    setTouched((p) => ({ ...p, [field]: true }));
  };
  const touch    = (field) => setTouched((t) => ({ ...t, [field]: true }));
  // NEW: accountManager added so it is touched on submit and shows its error
  const touchAll = () => setTouched({ accountName: true, industry: true, location: true, accountManager: true });

  /* ── POC helpers ── */
  const updatePoc = (idx, field, value) => {
    setPocs((prev) => prev.map((p, i) => i === idx ? { ...p, [field]: value } : p));
    setPocTouched((prev) => {
      const next = [...prev];
      next[idx]  = { ...next[idx], [field]: true };
      return next;
    });
  };
  const addPoc    = () => { setPocs((p) => [...p, blankPoc()]); setPocTouched((p) => [...p, {}]); };
  const removePoc = (idx) => {
    if (pocs.length === 1) return;           // keep at least one
    setPocs((p) => p.filter((_, i) => i !== idx));
    setPocTouched((p) => p.filter((_, i) => i !== idx));
  };
  const touchAllPocs = () =>
    setPocTouched(pocs.map(() => ({ name: true, position: true, email: true })));

  const handleSubmit = async (e) => {
    e.preventDefault();
    touchAll();
    touchAllPocs();
    if (!isValid) return;
    setSubmitError(null);
    try {
      if (onCreate) await onCreate({ ...formData, userId: formData.userId, pocs });
    } catch (err) {
      const msg = err?.response?.data?.error || "Failed to create account";
      setSubmitError(msg);
    }
  };

  /* ── static data ── */
  const industries = ["Technology","Healthcare","Finance","Retail","Manufacturing","Others"];

  const countries = [
    "Afghanistan","Albania","Algeria","Andorra","Angola","Antigua and Barbuda","Argentina","Armenia",
    "Australia","Austria","Azerbaijan","Bahamas","Bahrain","Bangladesh","Barbados","Belarus","Belgium",
    "Belize","Benin","Bhutan","Bolivia","Bosnia and Herzegovina","Botswana","Brazil","Brunei","Bulgaria",
    "Burkina Faso","Burundi","Cabo Verde","Cambodia","Cameroon","Canada","Central African Republic","Chad",
    "Chile","China","Colombia","Comoros","Congo (Congo-Brazzaville)","Costa Rica","Croatia","Cuba","Cyprus",
    "Czechia (Czech Republic)","Democratic Republic of the Congo","Denmark","Djibouti","Dominica",
    "Dominican Republic","Ecuador","Egypt","El Salvador","Equatorial Guinea","Eritrea","Estonia",
    "Eswatini (fmr. Swaziland)","Ethiopia","Fiji","Finland","France","Gabon","Gambia","Georgia","Germany",
    "Ghana","Greece","Grenada","Guatemala","Guinea","Guinea-Bissau","Guyana","Haiti","Holy See","Honduras",
    "Hungary","Iceland","India","Indonesia","Iran","Iraq","Ireland","Israel","Italy","Jamaica","Japan",
    "Jordan","Kazakhstan","Kenya","Kiribati","Kuwait","Kyrgyzstan","Laos","Latvia","Lebanon","Lesotho",
    "Liberia","Libya","Liechtenstein","Lithuania","Luxembourg","Madagascar","Malawi","Malaysia","Maldives",
    "Mali","Malta","Marshall Islands","Mauritania","Mauritius","Mexico","Micronesia","Moldova","Monaco",
    "Mongolia","Montenegro","Morocco","Mozambique","Myanmar (formerly Burma)","Namibia","Nauru","Nepal",
    "Netherlands","New Zealand","Nicaragua","Niger","Nigeria","North Korea","North Macedonia","Norway",
    "Oman","Pakistan","Palau","Palestine State","Panama","Papua New Guinea","Paraguay","Peru","Philippines",
    "Poland","Portugal","Qatar","Romania","Russia","Rwanda","Saint Kitts and Nevis","Saint Lucia",
    "Saint Vincent and the Grenadines","Samoa","San Marino","Sao Tome and Principe","Saudi Arabia",
    "Senegal","Serbia","Seychelles","Sierra Leone","Singapore","Slovakia","Slovenia","Solomon Islands",
    "Somalia","South Africa","South Korea","South Sudan","Spain","Sri Lanka","Sudan","Suriname","Sweden",
    "Switzerland","Syria","Tajikistan","Tanzania","Thailand","Timor-Leste","Togo","Tonga",
    "Trinidad and Tobago","Tunisia","Turkey","Turkmenistan","Tuvalu","Uganda","Ukraine",
    "United Arab Emirates","United Kingdom","United States","Uruguay","Uzbekistan","Vanuatu","Venezuela",
    "Vietnam","Yemen","Zambia","Zimbabwe",
  ];

  const accountManagers = users.map(u => u.user_name);

  // NEW: countries passed into validate so the full-name check has access to the list
  const errors     = validate(formData, pocs, countries);
  const pocErrors  = errors._pocs || pocs.map(() => ({}));
  const isValid    = Object.keys(errors).filter((k) => k !== "_pocs").length === 0 &&
                     pocErrors.every((e) => Object.keys(e).length === 0);

  const err  = (f) => touched[f] && errors[f];
  const hasE = (f) => !!(touched[f] && errors[f]);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 backdrop-blur-[2px] p-4">
      <div className="w-full max-w-4xl rounded-[28px] bg-white shadow-2xl flex flex-col max-h-[92vh]">

        {/* Header */}
        <div className="bg-[#0D1046] text-white px-8 py-5 flex items-start justify-between flex-shrink-0 rounded-t-[28px]">
          <div>
            <h2 className="text-[30px] leading-none font-extrabold tracking-wide uppercase">
              Create New Account
            </h2>
            <p className="mt-1 text-[12px] tracking-[0.2em] uppercase text-white/80 font-semibold">
              Client Portfolio Module
            </p>
          </div>
          <button type="button" onClick={onClose}
            className="text-white/70 hover:text-white text-3xl leading-none" aria-label="Close modal">×</button>
        </div>

        {/* Scrollable form body */}
        <form onSubmit={handleSubmit} noValidate className="overflow-y-auto px-8 py-7 flex-1">

          {/* ── Account Details ── */}
          <section>
            <h3 className="text-[18px] font-extrabold tracking-wide text-[#0D1046] uppercase">Account Details</h3>
            <div className="mt-3 border-b border-slate-100" />
            {submitError && (
              <div className="mt-4 flex items-center gap-3 bg-red-50 border border-red-200 text-red-700 text-sm font-semibold rounded-xl px-4 py-3">
                <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                </svg>
                {submitError}
              </div>
            )}
            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-5">

              <Field label="Account Name *" error={err("accountName")}>
                <input value={formData.accountName}
                  onChange={(e) => handleChange("accountName", e.target.value)}
                  onBlur={() => touch("accountName")}
                  placeholder="e.g. Global Tech Solutions"
                  className={inputCls(hasE("accountName"))} />
              </Field>

              <SearchableSelect label="Industry *" value={formData.industry} options={industries}
                placeholder="Type or select industry" hasError={hasE("industry")} error={err("industry")}
                onChange={(v) => handleChange("industry", v)} onBlur={() => touch("industry")} />

              <SearchableSelect label="Location *" value={formData.location} options={countries}
                placeholder="Type or select location" hasError={hasE("location")} error={err("location")}
                onChange={(v) => handleChange("location", v)} onBlur={() => touch("location")} />

            </div>
          </section>

          {/* ── Points of Contact ── */}
          <section className="mt-8">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h3 className="text-[18px] font-extrabold tracking-wide text-[#0D1046] uppercase">
                  Client Point of Contact
                </h3>
              </div>
              <button type="button" onClick={addPoc}
                className="flex items-center gap-1.5 text-red-600 text-sm font-extrabold uppercase tracking-wide hover:text-red-700 transition-colors">
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <path d="M7 1v12M1 7h12" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                </svg>
                Add POC
              </button>
            </div>
            <div className="mt-3 border-b border-slate-100" />

            <div className="mt-5 space-y-5">
              {pocs.map((poc, idx) => {
                const pe = pocErrors[idx] || {};
                const pt = pocTouched[idx] || {};
                return (
                  <div key={poc.id} className="rounded-2xl border border-slate-100 bg-slate-50/50 p-5 relative">

                    {/* Remove button — only shown when more than 1 POC */}
                    {pocs.length > 1 && (
                      <button type="button" onClick={() => removePoc(idx)}
                        className="absolute top-4 right-4 w-7 h-7 rounded-full bg-red-50 hover:bg-red-100 text-red-400 hover:text-red-600 flex items-center justify-center transition-colors"
                        title="Remove this POC">
                        <svg width="12" height="12" viewBox="0 0 14 14" fill="none">
                          <path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
                        </svg>
                      </button>
                    )}

                    {/* Badge */}
                    <p className="text-[11px] font-extrabold uppercase tracking-[0.2em]  text-gray-500  mb-4">
                    </p>

                    {/* Row 1: Name · Position · Email */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <Field label="Name *" error={pt.name && pe.name}>
                        <input value={poc.name} placeholder="Full Name"
                          onChange={(e) => updatePoc(idx, "name", e.target.value)}
                          onBlur={() => setPocTouched((prev) => { const n=[...prev]; n[idx]={...n[idx],name:true}; return n; })}
                          className={inputCls(!!(pt.name && pe.name))} />
                      </Field>
                      <Field label="Position *" error={pt.position && pe.position}>
                        <input value={poc.position} placeholder="Role"
                          onChange={(e) => updatePoc(idx, "position", e.target.value)}
                          onBlur={() => setPocTouched((prev) => { const n=[...prev]; n[idx]={...n[idx],position:true}; return n; })}
                          className={inputCls(!!(pt.position && pe.position))} />
                      </Field>
                      <Field label="Email *" error={pt.email && pe.email}>
                        <input type="email" value={poc.email} placeholder="email@example.com"
                          onChange={(e) => updatePoc(idx, "email", e.target.value)}
                          onBlur={() => setPocTouched((prev) => { const n=[...prev]; n[idx]={...n[idx],email:true}; return n; })}
                          className={inputCls(!!(pt.email && pe.email))} />
                      </Field>
                    </div>

                    {/* Row 2: Mobile Phone · Platform */}
                    <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Field label="Mobile Phone">
                        <PhoneInput
                          countryCode={poc.countryCode}
                          phone={poc.phone}
                          onCodeChange={(v) => updatePoc(idx, "countryCode", v)}
                          onPhoneChange={(v) => updatePoc(idx, "phone", v)}
                        />
                      </Field>
                      <Field label="Platform">
                        <input
                          value={poc.platform}
                          onChange={(e) => updatePoc(idx, "platform", e.target.value)}
                          placeholder="e.g. WhatsApp, Viber, Mobile"
                          className={inputCls(false)}
                        />
                      </Field>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* ── Account Manager ── */}
          <section className="mt-8">
            <h3 className="text-[18px] font-extrabold tracking-wide text-[#0D1046] uppercase">Account Manager Assigned</h3>
            <div className="mt-3 border-b border-slate-100" />
            <div className="mt-6">
              {/* NEW: onBlur added so the error also shows when the user tabs away without selecting */}
              <SearchableSelect label="Select Account Manager *" value={formData.accountManager}
                options={accountManagers} placeholder="Type or select account manager"
                hasError={hasE("accountManager")} error={err("accountManager")}
                onChange={(v) => handleChange("accountManager", v)} onBlur={() => touch("accountManager")} />
            </div>
          </section>

          {/* ── Footer ── */}
          <div className="mt-10 flex items-center justify-end gap-4">
            <button type="button" onClick={onClose}
              className="h-11 px-8 rounded-xl bg-slate-100 text-[#0D1046] font-extrabold tracking-wide uppercase text-sm hover:bg-slate-200 transition-colors">
              Cancel
            </button>
            <button type="submit"
              className={`h-11 px-10 rounded-xl text-white font-extrabold tracking-wide uppercase text-sm shadow-md transition-colors ${
                isValid ? "bg-red-600 hover:bg-red-700" : "bg-red-300 cursor-not-allowed"
              }`}>
              Create Account
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
