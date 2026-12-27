import { writeFileSync, mkdirSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const OUT = resolve(__dirname, '..', 'assets')
mkdirSync(OUT, { recursive: true })

const FONT_SANS = "'Segoe UI', -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif"
const FONT_MONO = "'JetBrains Mono', 'Cascadia Code', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function cornerBrackets(w, h, pad = 14, len = 18, color = '#F59E0B', strokeW = 2) {
  const x1 = pad
  const y1 = pad
  const x2 = w - pad
  const y2 = h - pad
  return `
  <g stroke="${color}" stroke-width="${strokeW}" stroke-linecap="square" fill="none" opacity="0.92">
    <path d="M ${x1} ${y1 + len} L ${x1} ${y1} L ${x1 + len} ${y1}"/>
    <path d="M ${x2 - len} ${y1} L ${x2} ${y1} L ${x2} ${y1 + len}"/>
    <path d="M ${x1} ${y2 - len} L ${x1} ${y2} L ${x1 + len} ${y2}"/>
    <path d="M ${x2 - len} ${y2} L ${x2} ${y2} L ${x2} ${y2 - len}"/>
  </g>`
}

function obsidianFrame(w, h, { glow = true, grid = true, bracketLen = 18, radius = 16, bracketColor = '#F59E0B' } = {}) {
  return `
  <rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="${radius}" fill="#090C12" stroke="#1E293B" stroke-width="1.2"/>
  ${grid ? `<rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="${radius - 1}" fill="url(#dotGrid)" opacity="0.55"/>` : ''}
  ${glow ? `<ellipse cx="${w / 2}" cy="0" rx="${w * 0.38}" ry="${Math.max(85, h * 0.42)}" fill="url(#amberGlow)"/>` : ''}
  <line x1="${w * 0.22}" y1="1.5" x2="${w * 0.78}" y2="1.5" stroke="url(#topBeam)" stroke-width="1.5"/>
  ${cornerBrackets(w, h, 14, bracketLen, bracketColor, 2)}`
}

function sharedDefs() {
  return `
  <defs>
    <pattern id="dotGrid" width="24" height="24" patternUnits="userSpaceOnUse">
      <circle cx="2" cy="2" r="0.9" fill="#334155" opacity="0.45"/>
    </pattern>
    <radialGradient id="amberGlow" cx="50%" cy="0%" r="70%">
      <stop offset="0%" stop-color="#F59E0B" stop-opacity="0.14"/>
      <stop offset="55%" stop-color="#F59E0B" stop-opacity="0.03"/>
      <stop offset="100%" stop-color="#090C12" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="topBeam" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#F59E0B" stop-opacity="0"/>
      <stop offset="50%" stop-color="#FBBF24" stop-opacity="0.9"/>
      <stop offset="100%" stop-color="#F59E0B" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="titleMetal" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#FFFFFF"/>
      <stop offset="58%" stop-color="#F8FAFC"/>
      <stop offset="100%" stop-color="#FDE68A"/>
    </linearGradient>
    <linearGradient id="goldFade" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#F59E0B" stop-opacity="0"/>
      <stop offset="50%" stop-color="#F59E0B" stop-opacity="0.75"/>
      <stop offset="100%" stop-color="#F59E0B" stop-opacity="0"/>
    </linearGradient>
    <filter id="softGlow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="4" result="blur"/>
      <feMerge>
        <feMergeNode in="blur"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>
  </defs>`
}

// =========================================================================
// 1. HERO BANNER (Animated Milestone Ticker + Scanning Horizon Beam)
// =========================================================================
function buildHero() {
  const w = 900
  const h = 330
  const milestones = [
    'APPLICATION DEVELOPER INTERN  ·  DISKOMINFO PURWAKARTA',
    'TOEFL PREDICTION SCORE 557  ·  CENTRAL COURSE PARE',
    'JUARA UMUM ARJUNA (3 GOLD)  ·  JUARA UMUM LOGICFEST',
    'SEKRETARIS UMUM OSIS  ·  KETUA GARUDA PENEGAK 2026',
  ]

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Razief Afkar Rusli - Full-Stack Web, Mobile Flutter, Cybersecurity">
  ${sharedDefs()}
  <style>
    .title { font-family: ${FONT_SANS}; font-size: 46px; font-weight: 800; letter-spacing: 6.5px; fill: url(#titleMetal); }
    .sub { font-family: ${FONT_MONO}; font-size: 12px; font-weight: 600; letter-spacing: 3px; fill: #FBBF24; }
    .meta { font-family: ${FONT_MONO}; font-size: 10px; font-weight: 500; letter-spacing: 1.8px; fill: #64748B; }
    .ticker { font-family: ${FONT_MONO}; font-size: 12.5px; font-weight: 600; letter-spacing: 2px; fill: #E2E8F0; opacity: 0; }
    .status { font-family: ${FONT_MONO}; font-size: 11px; font-weight: 700; letter-spacing: 2.2px; fill: #FDE68A; }
    @keyframes cycle {
      0%, 2% { opacity: 0; transform: translateY(7px); }
      7%, 20% { opacity: 1; transform: translateY(0px); }
      25%, 100% { opacity: 0; transform: translateY(-7px); }
    }
    @keyframes pulseDot {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.35; }
    }
    @keyframes sweep {
      0% { transform: translateX(-260px); opacity: 0; }
      20% { opacity: 0.7; }
      80% { opacity: 0.7; }
      100% { transform: translateX(920px); opacity: 0; }
    }
    .t0 { animation: cycle 16s ease-in-out infinite 0s; }
    .t1 { animation: cycle 16s ease-in-out infinite 4s; }
    .t2 { animation: cycle 16s ease-in-out infinite 8s; }
    .t3 { animation: cycle 16s ease-in-out infinite 12s; }
    .dot { animation: pulseDot 2.2s ease-in-out infinite; }
    .beam { animation: sweep 7s linear infinite; }
  </style>

  ${obsidianFrame(w, h, { bracketLen: 22 })}

  <!-- Subtle Animated Scan Beam -->
  <rect class="beam" x="0" y="1" width="220" height="2" fill="url(#topBeam)"/>

  <!-- Top Telemetry Row -->
  <text x="38" y="38" class="meta">SYS // ID-260930 · PURWAKARTA, ID</text>
  <text x="${w - 38}" y="38" text-anchor="end" class="meta">SMKN 2 PURWAKARTA · RPL</text>

  <!-- Center Hero Identity -->
  <text x="${w / 2}" y="132" text-anchor="middle" class="title" filter="url(#softGlow)">RAZIEF AFKAR RUSLI</text>
  <text x="${w / 2}" y="164" text-anchor="middle" class="sub">FULL-STACK WEB  ·  MOBILE FLUTTER  ·  CYBERSECURITY</text>

  <!-- Subtle Gold Horizon Divider -->
  <line x1="250" y1="188" x2="650" y2="188" stroke="url(#goldFade)" stroke-width="1"/>

  <!-- Animated Rotating Real Milestones -->
  ${milestones
    .map(
      (line, idx) =>
        `<text x="${w / 2}" y="224" text-anchor="middle" class="ticker t${idx}">${esc(line)}</text>`
    )
    .join('\n  ')}

  <!-- Status Badge Frame -->
  <g transform="translate(${w / 2 - 148}, 256)">
    <rect x="0" y="0" width="296" height="36" rx="8" fill="#0F1522" stroke="#F59E0B" stroke-opacity="0.55" stroke-width="1.2"/>
    <circle cx="24" cy="18" r="4" fill="#34D399" class="dot"/>
    <text x="156" y="22" text-anchor="middle" class="status">OPEN FOR COLLABORATION</text>
  </g>
</svg>`

  writeFileSync(resolve(OUT, 'hero.svg'), svg, 'utf8')
}

// =========================================================================
// 2. ARSENAL (Categorized Core Stack in Obsidian HUD Style)
// =========================================================================
function buildArsenal() {
  const w = 900
  const h = 448

  const rows = [
    {
      label: 'FRONTEND & MOBILE',
      stroke: '#38BDF8',
      labelColor: '#7DD3FC',
      bg: '#0B1626',
      items: ['TYPESCRIPT', 'REACT 19', 'TAILWIND CSS', 'FLUTTER', 'DART', 'VITE'],
    },
    {
      label: 'BACKEND & DATABASE',
      stroke: '#FB7185',
      labelColor: '#FDA4AF',
      bg: '#1C0E17',
      items: ['LARAVEL', 'PHP', 'NODE.JS', 'EXPRESS', 'MYSQL', 'SUPABASE'],
    },
    {
      label: 'SYSTEMS & SECURITY',
      stroke: '#FBBF24',
      labelColor: '#FDE68A',
      bg: '#1B150B',
      items: ['RUST', 'PYTHON', 'STRICT CSP / SRI', 'CLOUDFLARE WAF', 'GIT'],
    },
    {
      label: 'DESIGN & DELIVERY',
      stroke: '#34D399',
      labelColor: '#6EE7B7',
      bg: '#0B1B17',
      items: ['UI/UX DESIGN', 'FIGMA', 'FRAMER MOTION', 'REST API', 'PAYMENT GATEWAY'],
    },
  ]

  const startY = 122
  const rowGap = 80

  const rowsMarkup = rows
    .map((row, rIdx) => {
      const yBase = startY + rIdx * rowGap
      const gap = 12
      const padX = 28
      const pillH = 34
      const widths = row.items.map((item) => Math.max(76, Math.round(item.length * 7.6 + padX)))
      const totalW = widths.reduce((a, b) => a + b, 0) + gap * (row.items.length - 1)
      let curX = (w - totalW) / 2

      const pills = row.items
        .map((item, i) => {
          const pw = widths[i]
          const px = curX
          curX += pw + gap
          return `
    <g transform="translate(${px.toFixed(1)}, ${yBase + 16})">
      <rect x="0" y="0" width="${pw}" height="${pillH}" rx="7" fill="${row.bg}" stroke="${row.stroke}" stroke-opacity="0.62" stroke-width="1.2"/>
      <text x="${(pw / 2).toFixed(1)}" y="21" text-anchor="middle" class="chip">${esc(item)}</text>
    </g>`
        })
        .join('')

      return `
  <text x="${w / 2}" y="${yBase}" text-anchor="middle" class="cat" fill="${row.labelColor}">${esc(row.label)}</text>${pills}`
    })
    .join('\n')

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Technical Arsenal - Razief Afkar Rusli">
  ${sharedDefs()}
  <style>
    .hdr { font-family: ${FONT_SANS}; font-size: 22px; font-weight: 800; letter-spacing: 8px; fill: #FBBF24; }
    .sub { font-family: ${FONT_MONO}; font-size: 10px; font-weight: 500; letter-spacing: 2.6px; fill: #64748B; }
    .cat { font-family: ${FONT_MONO}; font-size: 11px; font-weight: 700; letter-spacing: 2.6px; }
    .chip { font-family: ${FONT_MONO}; font-size: 11px; font-weight: 700; letter-spacing: 1px; fill: #F1F5F9; }
  </style>

  ${obsidianFrame(w, h, { bracketLen: 20 })}

  <!-- Section Title -->
  <line x1="80" y1="54" x2="345" y2="54" stroke="url(#goldFade)" stroke-width="1"/>
  <text x="${w / 2}" y="61" text-anchor="middle" class="hdr" filter="url(#softGlow)">ARSENAL</text>
  <line x1="555" y1="54" x2="820" y2="54" stroke="url(#goldFade)" stroke-width="1"/>
  <text x="${w / 2}" y="82" text-anchor="middle" class="sub">// PRODUCTION STACK · VERIFIED SKILLS</text>

  ${rowsMarkup}
</svg>`

  writeFileSync(resolve(OUT, 'arsenal.svg'), svg, 'utf8')
}

// =========================================================================
// 3. SECTION HEADERS (Shipped Systems, Contribution Grid, Connect)
// =========================================================================
function buildSectionHeader(filename, title, subtitle) {
  const w = 900
  const h = 72
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}">
  ${sharedDefs()}
  <style>
    .hdr { font-family: ${FONT_SANS}; font-size: 20px; font-weight: 800; letter-spacing: 7px; fill: #FBBF24; }
    .sub { font-family: ${FONT_MONO}; font-size: 10px; font-weight: 500; letter-spacing: 2.4px; fill: #64748B; }
  </style>
  <line x1="40" y1="28" x2="290" y2="28" stroke="url(#goldFade)" stroke-width="1"/>
  <text x="${w / 2}" y="34" text-anchor="middle" class="hdr" filter="url(#softGlow)">${esc(title)}</text>
  <line x1="610" y1="28" x2="860" y2="28" stroke="url(#goldFade)" stroke-width="1"/>
  <text x="${w / 2}" y="58" text-anchor="middle" class="sub">${esc(subtitle)}</text>
</svg>`

  writeFileSync(resolve(OUT, filename), svg, 'utf8')
}

// =========================================================================
// 4. CLICKABLE SHIPPED SYSTEM CARDS (6 Individual Obsidian HUD Tiles)
// =========================================================================
function buildProjectCards() {
  const projects = [
    {
      file: 'proj-striv.svg',
      code: '01 · FLUTTER APK',
      title: 'Striv',
      line1: 'Offline-first UTBK-SNBT & TKA',
      line2: 'exam prep app for Android & Web',
      stack: 'FLUTTER · DART',
      accent: '#38BDF8',
    },
    {
      file: 'proj-pustaka.svg',
      code: '02 · LIVE STORE',
      title: 'Pustaka Bahan Ajar',
      line1: 'Digital teaching module store',
      line2: 'with gateway & auto-delivery',
      stack: 'LARAVEL · MIDTRANS',
      accent: '#FBBF24',
    },
    {
      file: 'proj-arrahman.svg',
      code: '03 · SCHOOL SPMB',
      title: 'KB Ar-Rahman SPMB',
      line1: 'Online admissions portal with',
      line2: 'AES-GCM security & Excel export',
      stack: 'REACT · TYPESCRIPT',
      accent: '#34D399',
    },
    {
      file: 'proj-purwakarta.svg',
      code: '04 · DISKOMINFO PKL',
      title: 'Purwakartakab Portal',
      line1: 'Official government subdomain',
      line2: '& desa.id service directory',
      stack: 'REACT · NODE · MYSQL',
      accent: '#38BDF8',
    },
    {
      file: 'proj-kafka.svg',
      code: '05 · INTERACTIVE WEB',
      title: 'Franz Kafka Archive',
      line1: 'Philosophical monograph with',
      line2: 'real-time halftone engine',
      stack: 'REACT · CANVAS',
      accent: '#A78BFA',
    },
    {
      file: 'proj-digisafe.svg',
      code: '06 · CYBERSECURITY',
      title: 'DigiSafe Purwakarta',
      line1: 'Cyber literacy platform with',
      line2: '6 minigames & Bot Digika',
      stack: 'LARAVEL · SECURITY',
      accent: '#FB7185',
    },
  ]

  const w = 290
  const h = 140

  for (const p of projects) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(p.title)}">
  <defs>
    <linearGradient id="cBeam" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${p.accent}" stop-opacity="0"/>
      <stop offset="50%" stop-color="${p.accent}" stop-opacity="0.75"/>
      <stop offset="100%" stop-color="${p.accent}" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <style>
    .code { font-family: ${FONT_MONO}; font-size: 9.5px; font-weight: 700; letter-spacing: 1.5px; fill: ${p.accent}; }
    .ttl { font-family: ${FONT_SANS}; font-size: 16.5px; font-weight: 800; fill: #F8FAFC; }
    .dsc { font-family: ${FONT_SANS}; font-size: 11.5px; fill: #94A3B8; }
    .stk { font-family: ${FONT_MONO}; font-size: 9.5px; font-weight: 600; letter-spacing: 1.2px; fill: #CBD5E1; }
  </style>
  <rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="12" fill="#0B0F19" stroke="#1E293B" stroke-width="1.2"/>
  <line x1="40" y1="1.5" x2="${w - 40}" y2="1.5" stroke="url(#cBeam)" stroke-width="1.5"/>
  ${cornerBrackets(w, h, 8, 10, p.accent, 1.5)}

  <circle cx="22" cy="24" r="3.2" fill="${p.accent}"/>
  <text x="32" y="27.5" class="code">${esc(p.code)}</text>

  <text x="20" y="54" class="ttl">${esc(p.title)}</text>
  <text x="20" y="75" class="dsc">${esc(p.line1)}</text>
  <text x="20" y="92" class="dsc">${esc(p.line2)}</text>

  <line x1="20" y1="108" x2="${w - 20}" y2="108" stroke="#1E293B" stroke-width="1"/>
  <text x="20" y="125" class="stk">${esc(p.stack)}</text>

  <!-- Arrow icon -->
  <g transform="translate(${w - 32}, 115)" stroke="${p.accent}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" fill="none">
    <path d="M 2 9 L 10 1"/>
    <path d="M 4 1 L 10 1 L 10 7"/>
  </g>
</svg>`

    writeFileSync(resolve(OUT, p.file), svg, 'utf8')
  }
}

// =========================================================================
// 5. CLICKABLE CONNECT UPLINK CARDS (3x2 Grid Matching Reference Video)
// =========================================================================
function buildConnectCards() {
  const items = [
    {
      file: 'connect-portfolio.svg',
      title: 'PORTFOLIO',
      status: 'LIVE · RAZIEFAFKAR.MY.ID',
      accent: '#F59E0B',
      icon: `<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4a12 12 0 0 1 0 16M12 4a12 12 0 0 0 0 16"/>`,
    },
    {
      file: 'connect-instagram.svg',
      title: 'INSTAGRAM',
      status: 'CONNECTED · @RZIFAFKARR',
      accent: '#FB7185',
      icon: `<rect x="4" y="4" width="16" height="16" rx="4"/><circle cx="12" cy="12" r="3.6"/><circle cx="16.8" cy="7.2" r="0.9" fill="currentColor" stroke="none"/>`,
    },
    {
      file: 'connect-whatsapp.svg',
      title: 'WHATSAPP',
      status: 'DIRECT · FAST RESPONSE',
      accent: '#34D399',
      icon: `<path d="M20 11.5a8.4 8.4 0 0 1-12.5 7.3L4 20l1.2-3.4A8.4 8.4 0 1 1 20 11.5Z"/>`,
    },
    {
      file: 'connect-email.svg',
      title: 'EMAIL',
      status: 'UPLINK · OFFICIAL MAIL',
      accent: '#38BDF8',
      icon: `<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M4 7l8 6 8-6"/>`,
    },
    {
      file: 'connect-cv.svg',
      title: 'RESUME PDF',
      status: 'VERIFIED · CV 2026',
      accent: '#FBBF24',
      icon: `<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h4"/>`,
    },
    {
      file: 'connect-toefl.svg',
      title: 'TOEFL 557',
      status: 'VERIFIED · CENTRAL COURSE',
      accent: '#A78BFA',
      icon: `<circle cx="12" cy="9" r="5"/><path d="M9 13.5L8 21l4-2.2L16 21l-1-7.5"/>`,
    },
  ]

  const w = 290
  const h = 84

  for (const item of items) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(item.title)}">
  <style>
    .ttl { font-family: ${FONT_MONO}; font-size: 13px; font-weight: 700; letter-spacing: 2px; fill: #F8FAFC; }
    .sts { font-family: ${FONT_MONO}; font-size: 9px; font-weight: 600; letter-spacing: 1.2px; fill: #94A3B8; }
  </style>
  <rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="11" fill="#0B0F19" stroke="#F59E0B" stroke-opacity="0.34" stroke-width="1.2"/>
  ${cornerBrackets(w, h, 7, 9, item.accent, 1.5)}

  <!-- Icon Container -->
  <rect x="18" y="21" width="42" height="42" rx="9" fill="#111827" stroke="${item.accent}" stroke-opacity="0.45" stroke-width="1.1"/>
  <g transform="translate(27, 30)" stroke="${item.accent}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" fill="none">
    ${item.icon}
  </g>

  <!-- Title & Status -->
  <text x="74" y="38" class="ttl">${esc(item.title)}</text>
  <circle cx="77.5" cy="54" r="2.8" fill="${item.accent}"/>
  <text x="86" y="57" class="sts">${esc(item.status)}</text>

  <!-- Right Arrow -->
  <g transform="translate(${w - 30}, 36)" stroke="#F59E0B" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" fill="none" opacity="0.85">
    <path d="M 2 10 L 10 2"/>
    <path d="M 4 2 L 10 2 L 10 8"/>
  </g>
</svg>`

    writeFileSync(resolve(OUT, item.file), svg, 'utf8')
  }
}

buildHero()
buildArsenal()
buildSectionHeader('projects-header.svg', 'SHIPPED SYSTEMS', '// PRODUCTION BUILDS · CLICK ANY MODULE TO INSPECT')
buildProjectCards()
buildSectionHeader('activity-header.svg', 'CONTRIBUTION GRID', '// AUTOMATED DAILY GRAPH · LIVE SNAKE VISUALIZER')
buildSectionHeader('connect-header.svg', 'CONNECT', '// ESTABLISHING UPLINK · RAZIEF AFKAR RUSLI')
buildConnectCards()

console.log('Generated all HUD SVG assets in assets/')
