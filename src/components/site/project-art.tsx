/**
 * Themed cover illustrations for projects that have no uploaded image.
 *
 * These are original, conceptual drawings of what a project is about (a node
 * graph for automation, a bookshelf for a catalog…), not screenshots. A real
 * thumbnail uploaded in /admin always replaces them.
 *
 * Every motif is drawn on an 800×450 canvas and keeps its subject inside the
 * band y≈115–335, so it survives the 2:1, 3:1 and 16:5 crops used on the site.
 */

export type ArtMotif = "security" | "flow" | "browser" | "dashboard" | "shop" | "library" | "scan";

const RULES: [RegExp, ArtMotif][] = [
  [/\bmri\b|brain|medical|scan|classif|neural|grad-?cam|research/i, "scan"],
  [/secur|middleware|csrf|\bcors\b|helmet|firewall/i, "security"],
  [/library|\bbooks?\b|catalog/i, "library"],
  [/commerce|\bshop|\bstore\b|waste|\bcart\b|marketplace/i, "shop"],
  [/extension|chrome|browser|\btabs?\b|\bram\b/i, "browser"],
  [/student|management|dashboard|admin|attendance|\bcrm\b/i, "dashboard"],
  [/workflow|automation|pipeline|\bflow|\bai\b/i, "flow"],
];

/** Pick a motif from the project's own words; null means "use abstract art". */
export function pickMotif(text: string): ArtMotif | null {
  for (const [re, motif] of RULES) if (re.test(text)) return motif;
  return null;
}

const A1 = "var(--accent)";
const A2 = "var(--accent-2)";
const A3 = "var(--accent-3)";
const PANEL = { fill: "rgb(255 255 255 / 0.035)", stroke: "rgb(255 255 255 / 0.13)" } as const;

/** Grey placeholder "text" line. */
function Bar({ x, y, w, h = 7, o = 0.4 }: { x: number; y: number; w: number; h?: number; o?: number }) {
  return <rect x={x} y={y} width={w} height={h} rx={h / 2} fill="white" opacity={o} />;
}

/** Gradients and filters the motifs share; ids are namespaced per cover. */
export function ArtDefs({ id }: { id: string }) {
  return (
    <>
      <linearGradient id={`${id}-acc`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" style={{ stopColor: A3 }} />
        <stop offset="0.5" style={{ stopColor: A1 }} />
        <stop offset="1" style={{ stopColor: A2 }} />
      </linearGradient>
      <linearGradient id={`${id}-panel`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="white" stopOpacity="0.08" />
        <stop offset="1" stopColor="white" stopOpacity="0.02" />
      </linearGradient>
      <radialGradient id={`${id}-heat`}>
        <stop offset="0" stopColor="#ff4d3d" stopOpacity="0.85" />
        <stop offset="0.35" stopColor="#ff9f1c" stopOpacity="0.55" />
        <stop offset="0.7" stopColor="#ffe066" stopOpacity="0.18" />
        <stop offset="1" stopColor="#ffe066" stopOpacity="0" />
      </radialGradient>
      <filter id={`${id}-blur`} x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="18" />
      </filter>
      <filter id={`${id}-soft`} x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="10" stdDeviation="12" floodColor="#000" floodOpacity="0.45" />
      </filter>
    </>
  );
}

export function ProjectArt({ motif, id }: { motif: ArtMotif; id: string }) {
  const p = { id };
  switch (motif) {
    case "security":
      return <SecurityArt {...p} />;
    case "flow":
      return <FlowArt {...p} />;
    case "browser":
      return <BrowserArt {...p} />;
    case "dashboard":
      return <DashboardArt {...p} />;
    case "shop":
      return <ShopArt {...p} />;
    case "library":
      return <LibraryArt {...p} />;
    case "scan":
      return <ScanArt {...p} />;
  }
}

// -----------------------------------------------------------------------------
// Workflow automation: trigger → AI step → actions
// -----------------------------------------------------------------------------
function FlowArt({ id }: { id: string }) {
  const line = `url(#${id}-acc)`;
  return (
    <g>
      <ellipse cx="400" cy="225" rx="120" ry="70" style={{ fill: A2 }} opacity="0.35" filter={`url(#${id}-blur)`} />
      {/* connectors */}
      <g fill="none" stroke={line} strokeWidth="2.2" strokeLinecap="round">
        <path d="M225 225 C 270 225, 280 225, 325 225" />
        <path d="M475 225 C 525 225, 525 165, 575 165" />
        <path d="M475 225 C 525 225, 525 285, 575 285" />
        <path d="M160 255 C 160 300, 230 305, 300 300" strokeDasharray="4 7" opacity="0.5" />
      </g>
      {[
        [225, 225],
        [325, 225],
        [475, 225],
        [575, 165],
        [575, 285],
      ].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="4.5" fill="#0d0907" stroke="white" strokeOpacity="0.8" strokeWidth="2" />
      ))}

      {/* trigger */}
      <g filter={`url(#${id}-soft)`}>
        <rect x="95" y="197" width="130" height="56" rx="14" fill={`url(#${id}-panel)`} stroke={PANEL.stroke} />
      </g>
      <circle cx="125" cy="225" r="15" style={{ fill: A3 }} opacity="0.2" />
      <path d="M128 213 L118 228 H126 L122 238 L133 222 H125 Z" style={{ fill: A3 }} />
      <Bar x={150} y={214} w={52} o={0.55} />
      <Bar x={150} y={229} w={36} h={6} o={0.22} />

      {/* AI step */}
      <g filter={`url(#${id}-soft)`}>
        <rect x="325" y="183" width="150" height="84" rx="18" fill="#1a120d" stroke={line} strokeWidth="2" />
      </g>
      <path d="M362 203 Q365 222 384 225 Q365 228 362 247 Q359 228 340 225 Q359 222 362 203Z" fill={line} />
      <path d="M386 196 Q387 203 394 204 Q387 205 386 212 Q385 205 378 204 Q385 203 386 196Z" fill="white" opacity="0.85" />
      <Bar x={400} y={209} w={56} h={8} o={0.6} />
      <Bar x={400} y={225} w={42} h={6} o={0.25} />
      <Bar x={400} y={238} w={50} h={6} o={0.25} />

      {/* actions */}
      {[
        { y: 137, icon: <path d="M596 165 l6 6 l12 -12" fill="none" style={{ stroke: A1 }} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /> },
        {
          y: 257,
          icon: (
            <g fill="none" style={{ stroke: A2 }} strokeWidth="2.4">
              <ellipse cx="605" cy="277" rx="10" ry="4" />
              <path d="M595 277 v15 c0 2.2 4.5 4 10 4 s10 -1.8 10 -4 v-15" />
              <path d="M595 284.5 c0 2.2 4.5 4 10 4 s10 -1.8 10 -4" />
            </g>
          ),
        },
      ].map(({ y, icon }) => (
        <g key={y}>
          <g filter={`url(#${id}-soft)`}>
            <rect x="575" y={y} width="130" height="56" rx="14" fill={`url(#${id}-panel)`} stroke={PANEL.stroke} />
          </g>
          <circle cx="605" cy={y + 28} r="15" fill="white" opacity="0.06" />
          {icon}
          <Bar x={630} y={y + 17} w={52} o={0.5} />
          <Bar x={630} y={y + 32} w={34} h={6} o={0.22} />
        </g>
      ))}

      {/* schedule node (dashed branch) */}
      <rect x="300" y="285" width="96" height="32" rx="10" fill="white" fillOpacity="0.03" stroke={PANEL.stroke} strokeDasharray="3 4" />
      <circle cx="318" cy="301" r="7" fill="none" stroke="white" strokeOpacity="0.5" strokeWidth="1.6" />
      <path d="M318 297 v4 l3 2" fill="none" stroke="white" strokeOpacity="0.6" strokeWidth="1.6" strokeLinecap="round" />
      <Bar x={333} y={298} w={48} h={6} o={0.25} />
    </g>
  );
}

// -----------------------------------------------------------------------------
// Browser extension: tabs going to sleep, memory gauge, shield
// -----------------------------------------------------------------------------
function BrowserArt({ id }: { id: string }) {
  const line = `url(#${id}-acc)`;
  const tabs = [0, 1, 2, 3, 4];
  const rows = [
    { w: 120, sleep: false },
    { w: 86, sleep: false },
    { w: 34, sleep: true },
    { w: 22, sleep: true },
  ];
  const C = 2 * Math.PI * 58;
  return (
    <g>
      <ellipse cx="290" cy="245" rx="110" ry="80" style={{ fill: A1 }} opacity="0.3" filter={`url(#${id}-blur)`} />
      <g filter={`url(#${id}-soft)`}>
        <rect x="140" y="110" width="520" height="232" rx="16" fill="#130e0b" stroke={PANEL.stroke} />
      </g>
      <path d="M140 148 H660" stroke="white" strokeOpacity="0.08" />
      {[160, 176, 192].map((x) => (
        <circle key={x} cx={x} cy="129" r="4.5" fill="white" opacity="0.2" />
      ))}
      {tabs.map((i) => {
        const x = 214 + i * 87;
        const asleep = i >= 2;
        return (
          <g key={i} opacity={asleep ? 0.45 : 1}>
            <rect x={x} y="117" width="80" height="24" rx="8" fill="white" fillOpacity={i === 0 ? 0.11 : 0.045} />
            <circle cx={x + 13} cy="129" r="4.5" style={{ fill: asleep ? "white" : i === 0 ? A1 : A3 }} opacity={asleep ? 0.4 : 0.9} />
            <Bar x={x + 23} y={126} w={asleep ? 30 : 42} h={6} o={0.35} />
            {asleep && (
              <text x={x + 62} y="133" fontSize="10" fontWeight="700" style={{ fill: A3 }} fontFamily="ui-monospace, monospace">
                z
              </text>
            )}
          </g>
        );
      })}

      {/* memory gauge */}
      <circle cx="270" cy="245" r="58" fill="none" stroke="white" strokeOpacity="0.07" strokeWidth="13" />
      <circle
        cx="270"
        cy="245"
        r="58"
        fill="none"
        stroke={line}
        strokeWidth="13"
        strokeLinecap="round"
        strokeDasharray={`${C * 0.36} ${C}`}
        transform="rotate(-90 270 245)"
      />
      <g transform="translate(270 245)">
        <rect x="-17" y="-17" width="34" height="34" rx="6" fill="#1a120d" stroke="white" strokeOpacity="0.55" strokeWidth="2" />
        <rect x="-8" y="-8" width="16" height="16" rx="2.5" fill={line} />
        {[-10, 0, 10].map((o) => (
          <g key={o} stroke="white" strokeOpacity="0.55" strokeWidth="2" strokeLinecap="round">
            <path d={`M${o} -17 v-6`} />
            <path d={`M${o} 17 v6`} />
            <path d={`M-17 ${o} h-6`} />
            <path d={`M17 ${o} h6`} />
          </g>
        ))}
      </g>

      {/* shield badge */}
      <g transform="translate(322 290)">
        <path d="M0 -24 L20 -16 V0 C20 13 11 21 0 26 C-11 21 -20 13 -20 0 V-16 Z" fill={line} />
        <path d="M-8 1 l6 6 l11 -12" fill="none" stroke="#0d0907" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
      </g>

      {/* per-tab memory rows */}
      {rows.map((r, i) => {
        const y = 182 + i * 36;
        return (
          <g key={i} opacity={r.sleep ? 0.55 : 1}>
            <rect x="388" y={y} width="246" height="28" rx="9" fill="white" fillOpacity="0.035" />
            <circle cx="404" cy={y + 14} r="5.5" style={{ fill: r.sleep ? "white" : i === 0 ? A1 : A3 }} opacity={r.sleep ? 0.35 : 0.9} />
            <Bar x={418} y={y + 11} w={58} h={6} o={0.35} />
            <rect x="490" y={y + 10} width="128" height="8" rx="4" fill="white" opacity="0.06" />
            <rect x="490" y={y + 10} width={r.w} height="8" rx="4" fill={r.sleep ? "white" : line} opacity={r.sleep ? 0.25 : 1} />
            {r.sleep && (
              <path
                d={`M${612} ${y + 7} a7 7 0 1 0 7 9 a5.5 5.5 0 0 1 -7 -9 Z`}
                style={{ fill: A3 }}
                opacity="0.9"
              />
            )}
          </g>
        );
      })}
    </g>
  );
}

// -----------------------------------------------------------------------------
// Management dashboard: stat cards, records table, chart
// -----------------------------------------------------------------------------
function DashboardArt({ id }: { id: string }) {
  const line = `url(#${id}-acc)`;
  const stats = [
    { x: 212, c: A1 },
    { x: 366, c: A3 },
    { x: 520, c: A2 },
  ];
  const rows = [0, 1, 2, 3];
  const bars = [44, 70, 52, 88, 64, 96];
  return (
    <g>
      <ellipse cx="420" cy="230" rx="170" ry="80" style={{ fill: A1 }} opacity="0.22" filter={`url(#${id}-blur)`} />
      <g filter={`url(#${id}-soft)`}>
        <rect x="130" y="110" width="545" height="232" rx="16" fill="#130e0b" stroke={PANEL.stroke} />
      </g>
      <path d="M192 110 V342" stroke="white" strokeOpacity="0.07" />
      {[138, 170, 202, 234, 266].map((y, i) => (
        <rect key={y} x="150" y={y} width="22" height="22" rx="7" style={{ fill: i === 0 ? A1 : "white" }} opacity={i === 0 ? 0.85 : 0.1} />
      ))}

      {stats.map((s, i) => (
        <g key={s.x}>
          <rect x={s.x} y="126" width="140" height="58" rx="12" fill={`url(#${id}-panel)`} stroke={PANEL.stroke} />
          <circle cx={s.x + 22} cy="155" r="11" style={{ fill: s.c }} opacity="0.85" />
          <Bar x={s.x + 42} y={143} w={44} h={9} o={0.65} />
          <Bar x={s.x + 42} y={160} w={30} h={6} o={0.22} />
          <polyline
            points={[0, 1, 2, 3, 4, 5].map((k) => `${s.x + 96 + k * 7},${165 - ((k * (i + 3)) % 5) * 4 - k * 1.5}`).join(" ")}
            fill="none"
            style={{ stroke: s.c }}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      ))}

      {/* records table */}
      <rect x="212" y="198" width="294" height="130" rx="12" fill="white" fillOpacity="0.025" stroke={PANEL.stroke} />
      <Bar x={228} y={210} w={70} h={6} o={0.3} />
      <Bar x={330} y={210} w={46} h={6} o={0.3} />
      <Bar x={440} y={210} w={40} h={6} o={0.3} />
      {rows.map((r) => {
        const y = 226 + r * 25;
        const active = r % 3 !== 2;
        return (
          <g key={r}>
            <path d={`M222 ${y} H496`} stroke="white" strokeOpacity="0.06" />
            <circle cx="236" cy={y + 12.5} r="8" style={{ fill: [A1, A3, A2, A1][r] }} opacity="0.75" />
            <Bar x={252} y={y + 9.5} w={[64, 52, 70, 46][r]} h={6} o={0.5} />
            <Bar x={330} y={y + 9.5} w={40} h={6} o={0.2} />
            <rect x="436" y={y + 5} width="48" height="15" rx="7.5" style={{ fill: active ? A3 : A2 }} opacity="0.22" />
            <rect x="446" y={y + 10.5} width="28" height="4" rx="2" style={{ fill: active ? A3 : A2 }} />
          </g>
        );
      })}

      {/* chart */}
      <rect x="520" y="198" width="140" height="130" rx="12" fill="white" fillOpacity="0.025" stroke={PANEL.stroke} />
      {bars.map((h, i) => (
        <rect key={i} x={536 + i * 20} y={314 - h} width="12" height={h} rx="4" fill={line} opacity={0.45 + i * 0.1} />
      ))}
    </g>
  );
}

// -----------------------------------------------------------------------------
// E-commerce for reusable / waste items: product cards + cart
// -----------------------------------------------------------------------------
function ShopArt({ id }: { id: string }) {
  const line = `url(#${id}-acc)`;
  const cards = [175, 340, 505];
  const items = [
    // bottle
    <g key="b" fill="none" stroke={line} strokeWidth="2.4" strokeLinejoin="round">
      <path d="M229 152 h12 v10 c8 4 12 10 12 18 v34 c0 4 -3 6 -6 6 h-24 c-3 0 -6 -2 -6 -6 v-34 c0 -8 4 -14 12 -18 Z" />
      <path d="M217 190 h36" opacity="0.6" />
    </g>,
    // box
    <g key="x" fill="none" stroke={line} strokeWidth="2.4" strokeLinejoin="round">
      <path d="M400 156 l34 16 v38 l-34 16 l-34 -16 v-38 Z" />
      <path d="M366 172 l34 16 l34 -16 M400 188 v38" />
      <path d="M383 164 l34 16" opacity="0.5" />
    </g>,
    // can
    <g key="c" fill="none" stroke={line} strokeWidth="2.4">
      <ellipse cx="565" cy="160" rx="22" ry="7" />
      <path d="M543 160 v54 c0 4 10 7 22 7 s22 -3 22 -7 v-54" />
      <path d="M543 178 c0 4 10 7 22 7 s22 -3 22 -7" opacity="0.5" />
    </g>,
  ];
  return (
    <g>
      <ellipse cx="400" cy="230" rx="180" ry="80" style={{ fill: A3 }} opacity="0.2" filter={`url(#${id}-blur)`} />
      {cards.map((x, i) => (
        <g key={x} transform={i === 1 ? "translate(0 -8)" : undefined}>
          <g filter={`url(#${id}-soft)`}>
            <rect x={x} y="125" width="120" height="205" rx="14" fill="#130e0b" stroke={i === 1 ? line : PANEL.stroke} strokeWidth={i === 1 ? 1.6 : 1} />
          </g>
          <rect x={x + 10} y="135" width="100" height="96" rx="10" fill={`url(#${id}-panel)`} />
          {items[i]}
          {/* eco leaf badge */}
          <circle cx={x + 96} cy="149" r="11" style={{ fill: A3 }} opacity="0.22" />
          <path
            d={`M${x + 90} ${155} c0 -8 6 -12 13 -12 c0 8 -5 12 -13 12 Z M${x + 90} ${155} l7 -7`}
            fill="none"
            style={{ stroke: A3 }}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <Bar x={x + 12} y={244} w={78} h={8} o={0.6} />
          <Bar x={x + 12} y={259} w={52} h={6} o={0.22} />
          <rect x={x + 12} y="288" width="36" height="9" rx="4.5" style={{ fill: A1 }} />
          <rect x={x + 70} y="281" width="38" height="22" rx="11" fill={line} />
          <path d={`M${x + 89} 287 v10 M${x + 84} 292 h10`} stroke="#0d0907" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      ))}
      {/* cart */}
      <g transform="translate(675 150)">
        <circle r="30" fill="#1a120d" stroke={PANEL.stroke} />
        <path d="M-14 -9 h5 l5 17 h15 l4 -12 h-21" fill="none" stroke="white" strokeOpacity="0.85" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="-2" cy="13" r="2.4" fill="white" />
        <circle cx="10" cy="13" r="2.4" fill="white" />
        <circle cx="18" cy="-20" r="9" fill={line} />
        <text x="18" y="-16.5" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0d0907" fontFamily="ui-sans-serif, sans-serif">
          3
        </text>
      </g>
    </g>
  );
}

// -----------------------------------------------------------------------------
// Book catalog: shelves, search, rack-number lookup
// -----------------------------------------------------------------------------
function LibraryArt({ id }: { id: string }) {
  const line = `url(#${id}-acc)`;
  const palette = [A1, A2, A3, "white"];
  const shelf = (baseY: number, seed: number) => {
    const books: React.ReactNode[] = [];
    let x = 150;
    let k = seed;
    while (x < 505) {
      k = (k * 9301 + 49297) % 233280;
      const r = k / 233280;
      const w = 16 + Math.round(r * 14);
      const h = 62 + Math.round(((k >> 3) % 100) * 0.3);
      if (x + w > 510) break;
      const c = palette[(k >> 2) % palette.length];
      const hot = seed === 7 && books.length === 6;
      books.push(
        <g key={x}>
          <rect
            x={x}
            y={baseY - h}
            width={w}
            height={h}
            rx="3"
            style={{ fill: hot ? undefined : c }}
            fill={hot ? line : undefined}
            opacity={hot ? 1 : c === "white" ? 0.14 : 0.3 + r * 0.35}
          />
          <rect x={x + 3} y={baseY - h + 10} width={w - 6} height="3" rx="1.5" fill="white" opacity={hot ? 0.9 : 0.3} />
          <rect x={x + 3} y={baseY - 16} width={w - 6} height="3" rx="1.5" fill="white" opacity={hot ? 0.9 : 0.2} />
        </g>,
      );
      x += w + 3;
    }
    return books;
  };
  return (
    <g>
      <ellipse cx="330" cy="230" rx="170" ry="80" style={{ fill: A2 }} opacity="0.22" filter={`url(#${id}-blur)`} />
      {shelf(226, 7)}
      <rect x="138" y="226" width="384" height="7" rx="3" fill="white" opacity="0.18" />
      {shelf(328, 3)}
      <rect x="138" y="328" width="384" height="7" rx="3" fill="white" opacity="0.18" />

      {/* search bar */}
      <g filter={`url(#${id}-soft)`}>
        <rect x="548" y="122" width="190" height="34" rx="17" fill="#1a120d" stroke={PANEL.stroke} />
      </g>
      <circle cx="569" cy="138" r="6" fill="none" stroke="white" strokeOpacity="0.7" strokeWidth="2" />
      <path d="M573.5 142.5 l5 5" stroke="white" strokeOpacity="0.7" strokeWidth="2" strokeLinecap="round" />
      <Bar x={588} y={135} w={84} h={6} o={0.4} />
      <rect x="690" y="130" width="38" height="16" rx="8" fill={line} />

      {/* magnifier with rack tag */}
      <path d="M357 168 C 420 175, 520 215, 588 238" fill="none" stroke={line} strokeWidth="1.6" strokeDasharray="3 6" opacity="0.7" />
      <circle cx="630" cy="250" r="48" fill="#1a120d" fillOpacity="0.85" stroke={line} strokeWidth="6" />
      <path d="M665 285 L700 320" stroke="white" strokeOpacity="0.85" strokeWidth="11" strokeLinecap="round" />
      <rect x="600" y="237" width="60" height="26" rx="6" fill="white" fillOpacity="0.08" style={{ stroke: A3 }} strokeWidth="1.4" />
      <text x="630" y="255" textAnchor="middle" fontSize="13" fontWeight="700" letterSpacing="1" style={{ fill: A3 }} fontFamily="ui-monospace, monospace">
        R-07
      </text>
    </g>
  );
}

// -----------------------------------------------------------------------------
// Medical imaging research: brain scan, Grad-CAM heat, CNN layers
// -----------------------------------------------------------------------------
function ScanArt({ id }: { id: string }) {
  const line = `url(#${id}-acc)`;
  const half =
    "M296 128 C 250 122, 214 150, 211 192 C 205 230, 210 272, 236 302 C 256 324, 284 328, 296 318 Z";
  const sulci = [
    "M288 150 C 264 154, 250 170, 256 190",
    "M258 140 C 243 150, 233 162, 229 180",
    "M230 202 C 250 206, 262 222, 254 240",
    "M286 204 C 270 214, 272 236, 289 246",
    "M238 262 C 255 262, 268 276, 261 294",
    "M286 268 C 275 282, 280 298, 292 304",
  ];
  const layers = [
    { x: 485, n: 4 },
    { x: 555, n: 5 },
    { x: 625, n: 3 },
  ];
  const ny = (n: number, i: number) => 225 + (i - (n - 1) / 2) * 34;
  return (
    <g>
      <ellipse cx="300" cy="225" rx="120" ry="100" style={{ fill: A1 }} opacity="0.25" filter={`url(#${id}-blur)`} />
      <defs>
        <clipPath id={`${id}-brain`}>
          <path d={half} />
          <path d={half} transform="translate(600 0) scale(-1 1)" />
        </clipPath>
      </defs>

      {/* scan frame */}
      <g fill="none" style={{ stroke: A3 }} strokeWidth="2.4" strokeLinecap="round" opacity="0.8">
        <path d="M188 136 v-22 h22 M390 114 h22 v22 M412 314 v22 h-22 M210 336 h-22 v-22" />
      </g>

      {[0, 1].map((side) => (
        <g key={side} transform={side ? "translate(600 0) scale(-1 1)" : undefined}>
          <path d={half} fill="white" fillOpacity="0.045" stroke={line} strokeWidth="2.2" />
          {sulci.map((d) => (
            <path key={d} d={d} fill="none" stroke="white" strokeOpacity="0.28" strokeWidth="1.8" strokeLinecap="round" />
          ))}
        </g>
      ))}
      <g clipPath={`url(#${id}-brain)`}>
        <circle cx="335" cy="190" r="70" fill={`url(#${id}-heat)`} />
        <circle cx="250" cy="270" r="34" fill={`url(#${id}-heat)`} opacity="0.55" />
      </g>
      <path d="M180 214 H420" style={{ stroke: A3 }} strokeWidth="1.5" opacity="0.6" />
      <rect x="180" y="210" width="240" height="8" style={{ fill: A3 }} opacity="0.08" />

      {/* CNN layers */}
      <g stroke="white" strokeOpacity="0.09" strokeWidth="1">
        <path d="M425 225 L485 174 M425 225 L485 276" strokeDasharray="3 5" strokeOpacity="0.3" />
        {layers.slice(0, -1).map((l, li) =>
          Array.from({ length: l.n }, (_, i) =>
            Array.from({ length: layers[li + 1].n }, (_, j) => (
              <path key={`${li}-${i}-${j}`} d={`M${l.x} ${ny(l.n, i)} L${layers[li + 1].x} ${ny(layers[li + 1].n, j)}`} />
            )),
          ),
        )}
      </g>
      {layers.map((l, li) =>
        Array.from({ length: l.n }, (_, i) => (
          <circle
            key={`${li}-${i}`}
            cx={l.x}
            cy={ny(l.n, i)}
            r="8"
            fill="#1a120d"
            style={{ stroke: [A3, A1, A2][li] }}
            strokeWidth="2.2"
          />
        )),
      )}
      {[64, 20, 10].map((w, i) => (
        <g key={i}>
          <rect x="645" y={ny(3, i) - 4} width="72" height="8" rx="4" fill="white" opacity="0.06" />
          <rect x="645" y={ny(3, i) - 4} width={w} height="8" rx="4" fill={i === 0 ? line : "white"} opacity={i === 0 ? 1 : 0.3} />
        </g>
      ))}
    </g>
  );
}

// -----------------------------------------------------------------------------
// Security middleware: a request passes the shield's layers to the app
// -----------------------------------------------------------------------------
function SecurityArt({ id }: { id: string }) {
  const line = `url(#${id}-acc)`;
  const shield = "M400 116 L480 146 V226 C480 282 446 316 400 336 C354 316 320 282 320 226 V146 Z";
  const layers = ["headers", "cors", "rate-limit", "csrf", "input"];
  const mono = "ui-monospace, SFMono-Regular, Menlo, monospace";
  return (
    <g>
      <ellipse cx="400" cy="226" rx="130" ry="100" style={{ fill: A1 }} opacity="0.3" filter={`url(#${id}-blur)`} />

      {/* request in, app out */}
      <g fill="none" stroke={line} strokeWidth="2.2" strokeLinecap="round">
        <path d="M205 226 H320" />
        <path d="M480 226 H592" />
      </g>
      <path d="M584 219 l9 7 l-9 7" fill="none" stroke="white" strokeOpacity="0.8" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />

      <g filter={`url(#${id}-soft)`}>
        <rect x="95" y="200" width="110" height="52" rx="14" fill={`url(#${id}-panel)`} stroke={PANEL.stroke} />
      </g>
      <text x="150" y="223" textAnchor="middle" fontSize="12" fontWeight="700" fill="white" opacity="0.85" fontFamily={mono}>
        GET /api
      </text>
      <Bar x={122} y={234} w={56} h={6} o={0.22} />

      {/* blocked request */}
      <path d="M200 128 C 250 132, 290 140, 318 160" fill="none" stroke="#fb7185" strokeWidth="2" strokeDasharray="4 6" opacity="0.8" />
      <circle cx="190" cy="127" r="13" fill="#fb7185" fillOpacity="0.18" stroke="#fb7185" strokeOpacity="0.7" />
      <path d="M185 122 l10 10 M195 122 l-10 10" stroke="#fb7185" strokeWidth="2.2" strokeLinecap="round" />

      {/* shield with middleware layers */}
      <g filter={`url(#${id}-soft)`}>
        <path d={shield} fill="#1a120d" stroke={line} strokeWidth="2.6" />
      </g>
      {layers.map((name, i) => {
        const y = 150 + i * 30;
        const w = i === 4 ? 92 : 116;
        return (
          <g key={name}>
            <rect x={400 - w / 2} y={y} width={w} height="22" rx="7" fill="white" fillOpacity={0.05} stroke="white" strokeOpacity="0.1" />
            <circle cx={400 - w / 2 + 12} cy={y + 11} r="3.5" style={{ fill: [A3, A1, A2, A3, A1][i] }} />
            <text x={400 - w / 2 + 22} y={y + 15} fontSize="11" fill="white" opacity="0.85" fontFamily={mono}>
              {name}
            </text>
          </g>
        );
      })}

      {/* the app, protected */}
      <g filter={`url(#${id}-soft)`}>
        <rect x="596" y="196" width="122" height="60" rx="14" fill={`url(#${id}-panel)`} stroke={PANEL.stroke} />
      </g>
      <circle cx="624" cy="226" r="14" style={{ fill: A3 }} opacity="0.2" />
      <path d="M617 226 l5 5 l10 -10" fill="none" style={{ stroke: A3 }} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <text x="646" y="223" fontSize="12" fontWeight="700" fill="white" opacity="0.85" fontFamily={mono}>
        200 OK
      </text>
      <Bar x={646} y={233} w={50} h={6} o={0.22} />
    </g>
  );
}
