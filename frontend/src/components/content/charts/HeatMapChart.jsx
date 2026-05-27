import { useState, useEffect } from "react";
import api from "../../../utils/apiHelper";

// --- Pure helpers ---

const normalizeMargin = (margin) => {
  const min = 0, max = 20000;
  return Math.max(1, Math.min(5, 1 + ((margin - min) / (max - min)) * 4));
};

const getZone = (tfi, margin) => {
  const normMargin = Math.min((margin || 0) / 16000, 1);
  const score = (tfi + normMargin) / 2;
  if (score < 0.40) return 'red';
  if (score < 0.60) return 'yellow';
  return 'green';
};

const spreadPoints = (pts) => {
  const MIN = 4.5;
  const p = pts.map(pt => ({ ...pt }));
  for (let pass = 0; pass < 15; pass++) {
    for (let i = 0; i < p.length; i++) {
      for (let j = i + 1; j < p.length; j++) {
        const dx = p[j].x - p[i].x;
        const dy = p[j].y - p[i].y;
        const d  = Math.sqrt(dx * dx + dy * dy);
        if (d > 0 && d < MIN) {
          const ov = (MIN - d) / 2;
          const nx = dx / d, ny = dy / d;
          p[i].x = Math.max(2, Math.min(98, p[i].x - nx * ov));
          p[i].y = Math.max(2, Math.min(98, p[i].y - ny * ov));
          p[j].x = Math.max(2, Math.min(98, p[j].x + nx * ov));
          p[j].y = Math.max(2, Math.min(98, p[j].y + ny * ov));
        } else if (d === 0) {
          p[j].x = Math.min(98, p[j].x + MIN * 0.8);
        }
      }
    }
  }
  return p;
};

// --- Constants ---

const DOT = {
  red:    { cls: 'bg-red-500',     glow: '#ef444460' },
  yellow: { cls: 'bg-amber-400',   glow: '#f59e0b60' },
  green:  { cls: 'bg-emerald-500', glow: '#10b98160' },
};

const ZONES = [
  {
    zone: 'red',
    title: 'Low (Red Zone)',
    tfiRange: '0.0 – 0.39',
    marginRange: '$0 – $4K',
    desc: 'Scarce talent pool',
    strategy: 'Premium pricing & niche targeting',
    dot: 'bg-red-500',
    card: 'bg-red-50 border-red-200',
  },
  {
    zone: 'yellow',
    title: 'Mid (Yellow Zone)',
    tfiRange: '0.40 – 0.59',
    marginRange: '$4K – $12K',
    desc: 'Moderate supply',
    strategy: 'Differentiation & value-add services',
    dot: 'bg-amber-400',
    card: 'bg-amber-50 border-amber-200',
  },
  {
    zone: 'green',
    title: 'High (Green Zone)',
    tfiRange: '0.60 – 1.0',
    marginRange: '$12K+',
    desc: 'Abundant talent pool',
    strategy: 'Scale operations & efficiency focus',
    dot: 'bg-emerald-500',
    card: 'bg-emerald-50 border-emerald-200',
  },
];

// Dots are mapped into the 10%–90% range so they always sit inside
// the chart with a cell-width margin from each edge:
//   x = 10 + tfi * 80        (tfi 0→10%, tfi 1→90%)
//   y = 10 + (1 - (norm-1)/4) * 80  (norm 5→10%=top, norm 1→90%=bottom)
//
// Grid lines at 0/20/40/60/80/100% form 5 equal cells.
// Each axis label sits at the CENTER of its cell (10/30/50/70/90%).

// Y ticks: each label centered in its cell (high margin at top)
const Y_TICKS = [
  { pct: 10, val: '$16K+',      lbl: 'Premium' },
  { pct: 30, val: '$12K–$16K',  lbl: 'High'    },
  { pct: 50, val: '$8K–$12K',   lbl: 'Medium'  },
  { pct: 70, val: '$4K–$8K',    lbl: 'Low'     },
  { pct: 90, val: '$0–$4K',     lbl: 'Thin'    },
];

// X ticks: each label centered in its cell (low TFI on left)
const X_TICKS = [
  { pct: 10, val: '0.0 – 0.2', lbl: 'Scarce'    },
  { pct: 30, val: '0.2 – 0.4', lbl: 'Limited'   },
  { pct: 50, val: '0.4 – 0.6', lbl: 'Moderate'  },
  { pct: 70, val: '0.6 – 0.8', lbl: 'Available' },
  { pct: 90, val: '0.8 – 1.0', lbl: 'Abundant'  },
];

const CHART_H = 460;

// --- Component ---

export default function HeatMapChart() {
  const [roles, setRoles]       = useState([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState(null);
  const [hoveredIdx, setHoveredIdx] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get('/roles');
        const raw = (res.data.roles || []).filter(r => r.tfi_score > 0);
        setRoles(spreadPoints(raw.map(r => ({
          name:      r.role_name,
          // Map across full [0, 100] so dots align with grid cell boundaries
          x: r.tfi_score * 100,
          y: (1 - (normalizeMargin(r.margin_per_hire) - 1) / 4) * 100,
          zone:      getZone(r.tfi_score, r.margin_per_hire),
          rawTfi:    r.tfi_score,
          rawMargin: r.margin_per_hire,
        }))));
      } catch (err) {
        setError(err.response?.data?.message || err.message || 'Failed to load');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return (
    <Placeholder>
      <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mx-auto mb-3" />
      <p className="text-slate-500 text-sm">Loading role data...</p>
    </Placeholder>
  );

  if (error) return (
    <Placeholder>
      <p className="text-red-600 font-semibold mb-1">Error loading role data</p>
      <p className="text-slate-500 text-sm">{error}</p>
    </Placeholder>
  );

  if (!roles.length) return (
    <Placeholder><p className="text-slate-500">No role data available</p></Placeholder>
  );

  const counts = { red: 0, yellow: 0, green: 0 };
  roles.forEach(r => counts[r.zone]++);

  return (
    <div className="rounded-xl bg-white p-6 shadow-sm border border-slate-200 hover:shadow-md transition-shadow">

      {/* ── Header ── */}
      <div className="flex items-start justify-between mb-5">
        <div>
          <h2 className="text-base font-bold text-slate-900 tracking-tight">
            Role Heat Map: Talent Supply vs. Margin
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">{roles.length} active roles · latest snapshot</p>
        </div>
        <div className="flex gap-2">
          {[
            { lbl: `${counts.red} Scarce`,    cls: 'bg-red-50 border-red-200 text-red-700'           },
            { lbl: `${counts.yellow} Moderate`, cls: 'bg-amber-50 border-amber-200 text-amber-700'   },
            { lbl: `${counts.green} Abundant`,  cls: 'bg-emerald-50 border-emerald-200 text-emerald-700' },
          ].map(b => (
            <span key={b.lbl} className={`px-2.5 py-1 rounded-md border text-xs font-semibold ${b.cls}`}>
              {b.lbl}
            </span>
          ))}
        </div>
      </div>

      <div className="flex gap-5">

        {/* ── Chart column ── */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start">

            {/* Y-axis title (rotated) */}
            <div
              className="flex items-center justify-center flex-shrink-0 mr-1"
              style={{ width: 16, height: CHART_H }}
            >
              <span
                className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest whitespace-nowrap"
                style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
              >
                Margin per Hire
              </span>
            </div>

            {/* Y-axis labels — absolutely positioned so each label centers on its grid line */}
            <div className="relative flex-shrink-0 pr-3" style={{ width: 80, height: CHART_H }}>
              {Y_TICKS.map(t => (
                <div
                  key={t.pct}
                  className="absolute right-3 flex flex-col items-end"
                  style={{ top: `${t.pct}%`, transform: 'translateY(-50%)' }}
                >
                  <span className="text-xs font-bold text-slate-700 leading-none">{t.val}</span>
                  <span className="text-[9px] text-slate-400 mt-0.5">{t.lbl}</span>
                </div>
              ))}
            </div>

            {/* Plot area + X-axis */}
            <div className="flex-1 min-w-0">

              {/* Plot */}
              <div
                className="relative rounded-lg border border-slate-300"
                style={{ height: CHART_H }}
              >
                {/* Diagonal gradient — bottom-left (low TFI + low margin) = red, top-right (high TFI + high margin) = green */}
                <div className="absolute inset-0 rounded-lg overflow-hidden pointer-events-none">
                  <svg width="100%" height="100%" preserveAspectRatio="none">
                    <defs>
                      <linearGradient id="hmGrad" x1="0%" y1="100%" x2="100%" y2="0%">
                        <stop offset="0%"   stopColor="#dc2626" stopOpacity="0.48" />
                        <stop offset="28%"  stopColor="#f97316" stopOpacity="0.40" />
                        <stop offset="50%"  stopColor="#eab308" stopOpacity="0.36" />
                        <stop offset="72%"  stopColor="#84cc16" stopOpacity="0.40" />
                        <stop offset="100%" stopColor="#22c55e" stopOpacity="0.50" />
                      </linearGradient>
                    </defs>
                    <rect width="100%" height="100%" fill="url(#hmGrad)" />
                  </svg>
                </div>

                {/* Grid lines — 6 lines each direction forming 5 equal cells */}
                <div className="absolute inset-0 rounded-lg overflow-hidden pointer-events-none">
                  {[0, 20, 40, 60, 80, 100].map(p => (
                    <div key={`h${p}`} className="absolute w-full border-t border-white/30" style={{ top: `${p}%` }} />
                  ))}
                  {[0, 20, 40, 60, 80, 100].map(p => (
                    <div key={`v${p}`} className="absolute h-full border-l border-white/30" style={{ left: `${p}%` }} />
                  ))}
                </div>


                {/* Dots — overflow: visible so tooltips aren't clipped */}
                <div className="absolute inset-0" style={{ overflow: 'visible' }}>
                  {roles.map((role, idx) => {
                    const isHov = hoveredIdx === idx;
                    const d = DOT[role.zone];
                    return (
                      <div
                        key={idx}
                        className="absolute cursor-pointer"
                        style={{
                          left: `${role.x}%`,
                          top:  `${role.y}%`,
                          transform: 'translate(-50%, -50%)',
                          zIndex: isHov ? 50 : 10,
                        }}
                        onMouseEnter={() => setHoveredIdx(idx)}
                        onMouseLeave={() => setHoveredIdx(null)}
                      >
                        <div
                          className={`w-4 h-4 rounded-full border-2 border-white shadow-md transition-all duration-150 ${d.cls} ${isHov ? 'scale-[1.8]' : ''}`}
                          style={isHov ? { boxShadow: `0 0 14px 3px ${d.glow}, 0 2px 6px rgba(0,0,0,0.25)` } : undefined}
                        />

                        {/* Tooltip */}
                        {isHov && (
                          <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 pointer-events-none whitespace-nowrap z-50">
                            <div className="bg-slate-900 rounded-xl px-4 py-2.5 shadow-2xl border border-slate-700/50">
                              <div className="text-sm font-bold text-white pb-1.5 mb-1.5 border-b border-slate-700">
                                {role.name}
                              </div>
                              <div className="space-y-1">
                                <div className="flex justify-between gap-6 text-xs">
                                  <span className="text-slate-400">TFI Score</span>
                                  <span className="font-mono font-bold text-blue-300">{role.rawTfi.toFixed(3)}</span>
                                </div>
                                <div className="flex justify-between gap-6 text-xs">
                                  <span className="text-slate-400">Margin / Hire</span>
                                  <span className="font-mono font-bold text-emerald-300">${role.rawMargin.toLocaleString()}</span>
                                </div>
                              </div>
                            </div>
                            {/* Caret */}
                            <div className="w-0 h-0 border-x-[5px] border-x-transparent border-t-[5px] border-t-slate-900 mx-auto" />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* X-axis labels — each centered on its grid line percentage */}
              <div className="relative mt-2" style={{ height: 40 }}>
                {X_TICKS.map(t => (
                  <div
                    key={t.pct}
                    className="absolute flex flex-col items-center"
                    style={{ left: `${t.pct}%`, transform: 'translateX(-50%)' }}
                  >
                    <span className="text-[10px] font-bold text-slate-700 whitespace-nowrap">{t.val}</span>
                    <span className="text-[9px] text-slate-400 uppercase tracking-wide">{t.lbl}</span>
                  </div>
                ))}
              </div>

              {/* X-axis title */}
              <div className="text-center mt-1.5">
                <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest">
                  Talent Frequency Index (TFI)
                </span>
              </div>

            </div>
          </div>
        </div>

        {/* ── Legend ── */}
        <div className="w-52 flex-shrink-0">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-3">
              Market Zones
            </h3>
            <div className="space-y-2.5">
              {ZONES.map(z => (
                <div key={z.zone} className={`rounded-lg border p-3 ${z.card}`}>
                  <div className="flex items-center gap-2 mb-1">
                    <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${z.dot}`} />
                    <span className="text-xs font-bold text-slate-800 leading-tight">{z.title}</span>
                  </div>
                  <div className="text-[9px] text-slate-500 space-y-0.5 mb-1">
                    <div>TFI: {z.tfiRange}</div>
                    <div>Margin: {z.marginRange}</div>
                  </div>
                  <div className="text-[10px] font-semibold text-slate-700">{z.strategy}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

function Placeholder({ children }) {
  return (
    <div
      className="rounded-xl bg-white p-8 shadow-sm border border-slate-200 flex items-center justify-center"
      style={{ minHeight: CHART_H }}
    >
      <div className="text-center">{children}</div>
    </div>
  );
}
