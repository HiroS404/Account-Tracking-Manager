import React, { useState, useEffect, useMemo, useRef } from 'react';

/* ─────────────────────────────────────────────────────────────
   FieldError
───────────────────────────────────────────────────────────── */
const FieldError = ({ msg }) =>
  msg ? (
    <p className="mt-1.5 flex items-center gap-1 text-[11px] font-bold text-red-500 uppercase tracking-wide">
      <svg width="11" height="11" viewBox="0 0 12 12" fill="none">
        <circle cx="6" cy="6" r="5" stroke="currentColor" strokeWidth="1.5" />
        <path d="M6 3.5v3M6 8.5v.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
      {msg}
    </p>
  ) : null;

/* ─────────────────────────────────────────────────────────────
   Field wrapper
───────────────────────────────────────────────────────────── */
function Field({ label, children, error }) {
  return (
    <div>
      <span className="block mb-2 text-[12px] font-extrabold uppercase tracking-[0.15em] text-gray-500">
        {label}
      </span>
      {children}
      <FieldError msg={error} />
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   inputCls helper
───────────────────────────────────────────────────────────── */
const inputCls = (hasError) =>
  `w-full h-11 rounded-xl border px-4 text-base font-semibold text-navy placeholder:text-[#B8C4DA] focus:outline-none focus:ring-2 transition-all ${
    hasError
      ? 'border-red-400 bg-red-50/30 focus:ring-red-200'
      : 'border-slate-100 bg-[#FBFDFF] focus:ring-[#0D1046]/20'
  }`;

/* ─────────────────────────────────────────────────────────────
   SearchableSelect  — type + pick from filtered list
───────────────────────────────────────────────────────────── */
function SearchableSelect({ label, value, options, placeholder, required = false, onChange, onBlur, hasError = false, error }) {
  const [isOpen, setIsOpen]       = useState(false);
  const [query, setQuery]         = useState("");
  const [openUpward, setOpenUpward] = useState(false);
  const wrapperRef = useRef(null);

  // Sort so the currently selected value always appears first, then the rest in original order
  const sortedOptions = useMemo(() => {
    if (!value) return options;
    return [value, ...options.filter((o) => o !== value)];
  }, [options, value]);

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sortedOptions;
    return sortedOptions.filter((o) => o.toLowerCase().includes(q));
  }, [sortedOptions, query]);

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
          onFocus={() => { setIsOpen(true); setQuery(""); /* reset so full list shows on open */ }}
          onChange={(e) => { setQuery(e.target.value); setIsOpen(true); onChange(e.target.value); }}
          placeholder={placeholder} className={triggerCls} required={required} />
        <button type="button" onMouseDown={(e) => e.preventDefault()}
          onClick={() => { if (!isOpen) { setIsOpen(true); setQuery(""); /* reset so full list shows on open */ } else setIsOpen(false); }}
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
function validate(form) {
  const errors = {};
  if (!form.accountName.trim()) errors.accountName = 'Account name is required.';
  if (!form.industry.trim())    errors.industry    = 'Industry is required.';      // renamed: technology → industry
  if (!form.location.trim())    errors.location    = 'Location is required.';      // renamed: country → location
  return errors;
}

/* ─────────────────────────────────────────────────────────────
   Static data
───────────────────────────────────────────────────────────── */
const INDUSTRIES = ['Technology', 'Healthcare', 'Finance', 'Retail', 'Manufacturing', 'Others'];

const COUNTRIES = [
  'Afghanistan','Albania','Algeria','Andorra','Angola','Antigua and Barbuda','Argentina','Armenia',
  'Australia','Austria','Azerbaijan','Bahamas','Bahrain','Bangladesh','Barbados','Belarus','Belgium',
  'Belize','Benin','Bhutan','Bolivia','Bosnia and Herzegovina','Botswana','Brazil','Brunei','Bulgaria',
  'Burkina Faso','Burundi','Cabo Verde','Cambodia','Cameroon','Canada','Central African Republic','Chad',
  'Chile','China','Colombia','Comoros','Congo (Congo-Brazzaville)','Costa Rica','Croatia','Cuba','Cyprus',
  'Czechia (Czech Republic)','Democratic Republic of the Congo','Denmark','Djibouti','Dominica',
  'Dominican Republic','Ecuador','Egypt','El Salvador','Equatorial Guinea','Eritrea','Estonia',
  'Eswatini (fmr. Swaziland)','Ethiopia','Fiji','Finland','France','Gabon','Gambia','Georgia','Germany',
  'Ghana','Greece','Grenada','Guatemala','Guinea','Guinea-Bissau','Guyana','Haiti','Holy See','Honduras',
  'Hungary','Iceland','India','Indonesia','Iran','Iraq','Ireland','Israel','Italy','Jamaica','Japan',
  'Jordan','Kazakhstan','Kenya','Kiribati','Kuwait','Kyrgyzstan','Laos','Latvia','Lebanon','Lesotho',
  'Liberia','Libya','Liechtenstein','Lithuania','Luxembourg','Madagascar','Malawi','Malaysia','Maldives',
  'Mali','Malta','Marshall Islands','Mauritania','Mauritius','Mexico','Micronesia','Moldova','Monaco',
  'Mongolia','Montenegro','Morocco','Mozambique','Myanmar (formerly Burma)','Namibia','Nauru','Nepal',
  'Netherlands','New Zealand','Nicaragua','Niger','Nigeria','North Korea','North Macedonia','Norway',
  'Oman','Pakistan','Palau','Palestine State','Panama','Papua New Guinea','Paraguay','Peru','Philippines',
  'Poland','Portugal','Qatar','Romania','Russia','Rwanda','Saint Kitts and Nevis','Saint Lucia',
  'Saint Vincent and the Grenadines','Samoa','San Marino','Sao Tome and Principe','Saudi Arabia',
  'Senegal','Serbia','Seychelles','Sierra Leone','Singapore','Slovakia','Slovenia','Solomon Islands',
  'Somalia','South Africa','South Korea','South Sudan','Spain','Sri Lanka','Sudan','Suriname','Sweden',
  'Switzerland','Syria','Tajikistan','Tanzania','Thailand','Timor-Leste','Togo','Tonga',
  'Trinidad and Tobago','Tunisia','Turkey','Turkmenistan','Tuvalu','Uganda','Ukraine',
  'United Arab Emirates','United Kingdom','United States','Uruguay','Uzbekistan','Vanuatu','Venezuela',
  'Vietnam','Yemen','Zambia','Zimbabwe',
];

/* ─────────────────────────────────────────────────────────────
   EditAccountModal
   Props:
     isOpen    boolean
     account   object  – the account being edited
                         expects: account_name, industry, location
     onSave    fn({ accountName, industry, location })
     onClose   fn()
───────────────────────────────────────────────────────────── */
export default function EditAccountModal({ isOpen, account, onSave, onClose }) {
  const [form, setForm]       = useState({ accountName: '', industry: '', location: '' }); // renamed fields
  const [touched, setTouched] = useState({});

  /* Pre-fill whenever the modal opens for a new account */
  useEffect(() => {
    if (isOpen && account) {
      setForm({
        accountName: account.account_name || '',
        industry:    account.industry     || '',  // renamed: technology → industry
        location:    account.location || account.country || '',
      });
      setTouched({});
    }
  }, [isOpen, account]);

  if (!isOpen) return null;

  const set      = (field, value) => { setForm((p) => ({ ...p, [field]: value })); touch(field); };
  const touch    = (field) => setTouched((t) => ({ ...t, [field]: true }));
  const touchAll = () => setTouched({ accountName: true, industry: true, location: true }); // renamed fields

  const errors  = validate(form);
  const isValid = Object.keys(errors).length === 0;

  const err  = (f) => touched[f] && errors[f];
  const hasE = (f) => !!(touched[f] && errors[f]);

  const handleSubmit = () => {
    touchAll();
    if (!isValid) return;
    onSave({ ...form });
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-[2px] z-[200]"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="fixed inset-0 z-[210] flex items-center justify-center px-4">
        <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden">

          {/* ── Header ── */}
          <div className="bg-gradient-to-r from-[#13123F] to-[#0D1046] text-white px-6 py-5 flex items-start justify-between flex-shrink-0">
            <div>
              <h2 className="text-3xl font-extrabold uppercase tracking-wide">
                Edit Account
              </h2>
              <p className="mt-1 text-[11px] uppercase tracking-[0.2em] text-white/70 font-semibold">
                Portfolio Management Module
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="text-white/60 hover:text-white text-3xl leading-none transition-colors"
              aria-label="Close"
            >
              ×
            </button>
          </div>

          {/* ── Body ── */}
          <div className="px-6 py-6 space-y-5">

            {/* Account Name */}
            <Field label="Account Name *" error={err('accountName')}>
              <input
                type="text"
                value={form.accountName}
                onChange={(e) => set('accountName', e.target.value)}
                onBlur={() => touch('accountName')}
                placeholder="e.g. Global Tech Solutions"
                className={inputCls(hasE('accountName'))}
              />
            </Field>

            {/* Industry — matches CreateAccountModal label & options */}
            <SearchableSelect
              label="Industry *"
              value={form.industry}
              options={INDUSTRIES}
              placeholder="Type or select industry"
              hasError={hasE('industry')}
              error={err('industry')}
              onChange={(v) => set('industry', v)}
              onBlur={() => touch('industry')}
            />

            {/* Location — matches CreateAccountModal label & options */}
            <SearchableSelect
              label="Location *"
              value={form.location}
              options={COUNTRIES}
              placeholder="Type or select location"
              hasError={hasE('location')}
              error={err('location')}
              onChange={(v) => set('location', v)}
              onBlur={() => touch('location')}
            />
          </div>

          {/* ── Footer ── */}
          <div className="px-6 pb-6 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="h-11 px-7 rounded-xl bg-slate-100 text-slate-500 text-sm font-extrabold uppercase tracking-[0.12em] hover:bg-slate-200 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              className={`h-11 px-8 rounded-xl text-white text-sm font-extrabold uppercase tracking-[0.12em] transition-colors ${
                isValid
                  ? 'bg-red-600 hover:bg-red-700 cursor-pointer'
                  : 'bg-[#F2A4AC] cursor-not-allowed'
              }`}
            >
              Save Changes
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
