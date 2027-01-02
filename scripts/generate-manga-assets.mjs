import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(__dirname, '..')
const ASSETS = resolve(ROOT, 'assets')
const ICONS_DIR = resolve(ASSETS, 'icons')

for (const dir of ['stats', 'projects', 'tech', 'buttons']) {
  mkdirSync(resolve(ASSETS, dir), { recursive: true })
}

const FONT_SANS = "'Segoe UI', -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif"
const FONT_MONO = "'Cascadia Mono', 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/** True 5-leaf Black Clover silhouette centered at (0,0), radius ~25 */
const CLOVER_5_PATHS = `
  <g transform="rotate(0)"><path d="M0,-3 C-7,-10 -8,-23 0,-25 C8,-23 7,-10 0,-3 Z"/></g>
  <g transform="rotate(68)"><path d="M0,-3 C-7,-10 -8,-23 0,-25 C8,-23 7,-10 0,-3 Z"/></g>
  <g transform="rotate(138)"><path d="M0,-3 C-7,-10 -8,-23 0,-25 C8,-23 7,-10 0,-3 Z"/></g>
  <g transform="rotate(-138)"><path d="M0,-3 C-7,-10 -8,-23 0,-25 C8,-23 7,-10 0,-3 Z"/></g>
  <g transform="rotate(-68)"><path d="M0,-3 C-7,-10 -8,-23 0,-25 C8,-23 7,-10 0,-3 Z"/></g>
  <path d="M-2,6 L-4.5,27 L2.5,27 L1.5,6 Z"/>
`

/**
 * Chamfered manga polygon string (cuts top-left & bottom-right corners by c px)
 */
function chamferPoints(x, y, w, h, c) {
  return `${x + c},${y} ${x + w},${y} ${x + w},${y + h - c} ${x + w - c},${y + h} ${x},${y + h} ${x},${y + c}`
}

// ============================================================================
// 1. STATS BAR BADGES (Right beneath Hero Banner, like Reference Image 4)
// ============================================================================
export function renderStatBadge({ label, value, iconSvg, width = 154 }) {
  const h = 40
  const padS = 3
  const bw = width - padS
  const bh = h - padS
  const c = 8
  const valW = Math.max(42, String(value).length * 10 + 18)
  const splitX = bw - valW

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${h}" viewBox="0 0 ${width} ${h}" role="img" aria-label="${esc(label)}: ${esc(value)}">
  <!-- Hard white manga offset drop shadow -->
  <polygon points="${chamferPoints(padS, padS, bw, bh, c)}" fill="#ffffff" opacity="0.22"/>
  <!-- Obsidian ink manga body -->
  <polygon points="${chamferPoints(0, 0, bw, bh, c)}" fill="#09090b" stroke="#ffffff" stroke-width="1.8" stroke-linejoin="miter"/>
  <!-- Inverted pure-white slanted value compartment -->
  <polygon points="${splitX + 6},1 ${bw - 1},1 ${bw - 1},${bh - c} ${bw - c},${bh - 1} ${splitX - 2},${bh - 1}" fill="#ffffff"/>
  <!-- Crisp icon -->
  <g transform="translate(11, 10.5)" fill="none" stroke="#ffffff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
    ${iconSvg}
  </g>
  <!-- Uppercase tracked label -->
  <text x="32" y="23.5" font-family="${FONT_MONO}" font-size="10.8" font-weight="800" letter-spacing="1.2" fill="#e4e4e7">${esc(label)}</text>
  <!-- High-contrast bold value -->
  <text x="${splitX + (valW / 2) + 1}" y="24" text-anchor="middle" font-family="${FONT_MONO}" font-size="13.5" font-weight="800" fill="#09090b">${esc(value)}</text>
</svg>`
}

const STAT_ICONS = {
  repos: `<path d="M2 3h10a2 2 0 0 1 2 2v11l-3-2H2a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><line x1="4.5" y1="7" x2="10.5" y2="7"/><line x1="4.5" y1="10" x2="8.5" y2="10"/>`,
  contribs: `<polygon points="8.5,1 2,9.5 7.5,9.5 6.5,15.5 13,7 7.5,7" fill="#ffffff" stroke="none"/>`,
  streak: `<path d="M8.5 1C9.8 4.4 13 6 13 10a5 5 0 1 1-10 0c0-2.5 1.4-4.5 2.7-6 .2 1.6 1 2.4 1.8 2.4C8.4 6.4 8.1 3.4 8.5 1z" fill="#ffffff" stroke="none"/>`,
  followers: `<circle cx="6.2" cy="5.5" r="2.7"/><path d="M1.2 14c.4-2.6 2.4-4 5-4s4.6 1.4 5 4"/><circle cx="11.8" cy="6.2" r="2"/><path d="M11.6 10.3c1.6.3 2.8 1.4 3.2 3.4"/>`,
}

const INITIAL_STATS = [
  { file: 'repos.svg', label: 'REPOS', value: '23', iconSvg: STAT_ICONS.repos, width: 152 },
  { file: 'contribs.svg', label: 'CONTRIBS', value: '135', iconSvg: STAT_ICONS.contribs, width: 158 },
  { file: 'streak.svg', label: 'STREAK', value: '5D', iconSvg: STAT_ICONS.streak, width: 152 },
  { file: 'followers.svg', label: 'FOLLOWERS', value: '4', iconSvg: STAT_ICONS.followers, width: 158 },
]

// Written in generateAllStatic() below

// ============================================================================
// 2. TOP PROJECTS MANGA REPO BADGES (Sharp Grimoire Repo Spell-Tags)
// ============================================================================
function renderProjectBadge({ name, width }) {
  const h = 34
  const padS = 3
  const bw = width - padS
  const bh = h - padS
  const c = 7

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${h}" viewBox="0 0 ${width} ${h}" role="img" aria-label="${esc(name)} repository">
  <polygon points="${chamferPoints(padS, padS, bw, bh, c)}" fill="#ffffff" opacity="0.22"/>
  <polygon points="${chamferPoints(0, 0, bw, bh, c)}" fill="#09090b" stroke="#ffffff" stroke-width="1.6"/>
  <!-- Inverted white slanted GitHub icon block on left -->
  <polygon points="${c},1 34,1 28,${bh - 1} 1,${bh - 1} 1,${c}" fill="#ffffff"/>
  <!-- Crisp GitHub Octocat icon -->
  <g transform="translate(8.5, 7.5) scale(0.68)">
    <path fill="#09090b" d="M12 1.27a11 11 0 0 0-3.48 21.46c.55.09.73-.28.73-.55v-1.84c-3.03.64-3.67-1.46-3.67-1.46-.55-1.29-1.28-1.65-1.28-1.65-.92-.65.1-.65.1-.65 1.1 0 1.73 1.1 1.73 1.1.92 1.65 2.57 1.2 3.21.92a2 2 0 0 1 .64-1.47c-2.47-.27-5.04-1.19-5.04-5.5 0-1.1.46-2.1 1.2-2.84a3.76 3.76 0 0 1 0-2.93s.91-.28 3.11 1.1c1.8-.49 3.7-.49 5.5 0 2.1-1.38 3.02-1.1 3.02-1.1a3.76 3.76 0 0 1 0 2.93c.83.74 1.2 1.74 1.2 2.94 0 4.21-2.57 5.13-5.04 5.4.45.37.82.92.82 2.02v3.03c0 .27.18.64.73.55A11 11 0 0 0 12 1.27"/>
  </g>
  <!-- Bold uppercase project title -->
  <text x="41" y="20.2" font-family="${FONT_MONO}" font-size="11.5" font-weight="800" letter-spacing="1.4" fill="#ffffff">${esc(name)}</text>
  <!-- Crisp manga external arrow -->
  <path d="M${bw - 17} 19 L${bw - 11} 13 M${bw - 16} 13 H${bw - 11} V18" fill="none" stroke="#a1a1aa" stroke-width="1.6" stroke-linecap="square"/>
</svg>`
}

const PROJECTS = [
  { file: 'digi-safe.svg', name: 'DIGI-SAFE', width: 162 },
  { file: 'striv.svg', name: 'STRIV', width: 126 },
  { file: 'franz-kafka.svg', name: 'FRANZ-KAFKA', width: 180 },
  { file: 'pustaka-bahan-ajar.svg', name: 'PUSTAKA-AJAR', width: 188 },
  { file: 'raziefafkarr.svg', name: 'RAZIEFAFKAR', width: 180 },
]

// Written in generateAllStatic() below

// ============================================================================
// 3. CUSTOM BLACK CLOVER 5-LEAF ANTI-MAGIC FLAME GRIMOIRE EMBLEM
//    (Mirrors the monochrome white-outlined flame sticker in Reference Image 4)
// ============================================================================
const GRIMOIRE_EMBLEM_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="220" height="240" viewBox="0 0 220 240" role="img" aria-label="Black Clover Five-Leaf Anti-Magic Grimoire Emblem">
  <defs>
    <pattern id="ht-flame" width="6" height="6" patternUnits="userSpaceOnUse">
      <circle cx="2" cy="2" r="1.15" fill="#ffffff" opacity="0.22"/>
    </pattern>
    <radialGradient id="core-glow" cx="50%" cy="62%" r="48%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.34"/>
      <stop offset="60%" stop-color="#71717a" stop-opacity="0.16"/>
      <stop offset="100%" stop-color="#09090b" stop-opacity="0"/>
    </radialGradient>
  </defs>

  <!-- Floating manga ink shards around anti-magic flame -->
  <g fill="#ffffff" opacity="0.88">
    <polygon points="34,54 44,44 41,59"/>
    <polygon points="184,48 195,56 181,61"/>
    <polygon points="18,144 27,138 25,151"/>
    <polygon points="196,158 205,150 202,165"/>
    <circle cx="56" cy="26" r="2.8"/>
    <circle cx="166" cy="28" r="2.4"/>
    <circle cx="192" cy="108" r="2.6"/>
    <circle cx="24" cy="96" r="2.2"/>
  </g>

  <!-- Outer bold white manga die-cut sticker flame silhouette -->
  <path d="M110,12
    C121,36 144,46 150,74
    C156,66 164,58 166,46
    C184,74 190,108 184,142
    C179,174 156,214 110,224
    C64,214 41,174 36,142
    C30,108 38,76 58,52
    C58,66 64,74 71,82
    C72,52 93,34 110,12 Z"
    fill="#09090b" stroke="#ffffff" stroke-width="6.5" stroke-linejoin="round"/>

  <!-- Inner halftone texture & monochrome flame depth -->
  <path d="M110,26
    C119,48 138,57 143,82
    C150,76 156,69 160,60
    C174,84 179,112 174,141
    C169,169 150,204 110,213
    C70,204 51,169 46,141
    C41,112 47,85 63,65
    C64,77 70,86 77,93
    C79,64 96,46 110,26 Z"
    fill="url(#ht-flame)" stroke="#ffffff" stroke-width="1.4" opacity="0.85"/>

  <!-- Inner roaring anti-magic flame tongues -->
  <path d="M110,48
    C125,74 154,94 156,136
    C158,169 138,198 110,204
    C82,198 62,169 64,136
    C66,94 95,74 110,48 Z"
    fill="url(#core-glow)" stroke="#e4e4e7" stroke-width="1.6" stroke-dasharray="14 6"/>

  <!-- Sharp inner dark obsidian shield medallion -->
  <polygon points="110,82 154,108 154,158 110,184 66,158 66,108" fill="#09090b" stroke="#ffffff" stroke-width="2.4"/>
  <polygon points="110,89 148,111 148,155 110,177 72,155 72,111" fill="none" stroke="#ffffff" stroke-width="0.9" opacity="0.45"/>

  <!-- Crisp 5-Leaf Black Clover Crest centered inside anti-magic flame -->
  <g transform="translate(110, 134) scale(1.22)" fill="#ffffff">
    ${CLOVER_5_PATHS}
  </g>

  <!-- Subtle bottom ink banner tag -->
  <polygon points="58,208 162,208 156,228 64,228" fill="#ffffff" stroke="#09090b" stroke-width="2"/>
  <text x="110" y="221.5" text-anchor="middle" font-family="${FONT_MONO}" font-size="10.5" font-weight="800" letter-spacing="2" fill="#09090b">5TH LEAF</text>
</svg>`

// Written in generateAllStatic() below

// ============================================================================
// 4. ALL 44 TECH STACK MANGA SPELL-BADGES (ZERO REMOVED, 100% RESPONSIVE)
// ============================================================================
function extractInnerSvg(iconFile, uidPrefix) {
  // Clean pure-vector Firebase flame (avoids 18KB embedded PNG patterns & xlink namespace bloat)
  if (iconFile === 'Firebase-Dark.svg') {
    return `<rect width="256" height="256" fill="#141418" rx="60"/><path fill="#FFA000" d="M58 189L82 34c1-4 6-5 8-1l25 46 10-19c2-4 7-4 9 0l65 129H58z"/><path fill="#F57C00" d="M141 128l-26-49L58 189l83-61z"/><path fill="#FFCA28" d="M199 189l-18-115c-1-4-5-6-8-3L58 189l64 36c4 2 9 2 13 0l64-36z"/>`
  }

  let raw = readFileSync(resolve(ICONS_DIR, iconFile), 'utf8').trim()
  const openEnd = raw.indexOf('>')
  const closeStart = raw.lastIndexOf('</svg>')
  let inner = raw.slice(openEnd + 1, closeStart)

  // Replace Skill-Icons default #242938 tile fill with deeper manga obsidian #141418
  inner = inner.replace(/#242938/gi, '#141418')
  // Convert legacy xlink:href to standard SVG2 href so XML never fails on undeclared xlink prefix
  inner = inner.replace(/xlink:href=/g, 'href=')

  // Namespace every id="..." and url(#...) and href="#..." to avoid any collision
  const ids = new Set()
  for (const m of inner.matchAll(/\bid="([^"]+)"/g)) {
    ids.add(m[1])
  }
  for (const id of ids) {
    const safeId = `${uidPrefix}_${id}`
    const escId = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    inner = inner
      .replace(new RegExp(`\\bid="${escId}"`, 'g'), `id="${safeId}"`)
      .replace(new RegExp(`url\\(#${escId}\\)`, 'g'), `url(#${safeId})`)
      .replace(new RegExp(`href="#${escId}"`, 'g'), `href="#${safeId}"`)
  }
  return inner
}

function renderTechMangaBadge({ slug, label, iconFile }) {
  const h = 40
  const padS = 2.5
  const bh = h - padS
  const c = 6.5
  // Compute generous crisp width based on uppercase monospace char count
  const textW = Math.ceil(label.length * 7.8)
  const bw = Math.max(96, 44 + textW + 16)
  const width = Math.ceil(bw + padS)
  const iconInner = extractInnerSvg(iconFile, `ic_${slug.replace(/[^a-z0-9]/gi, '')}`)

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${h}" viewBox="0 0 ${width} ${h}" role="img" aria-label="${esc(label)}">
  <!-- Hard manga ink offset shadow -->
  <polygon points="${chamferPoints(padS, padS, bw, bh, c)}" fill="#ffffff" opacity="0.18"/>
  <!-- Chamfered obsidian manga spell-card -->
  <polygon points="${chamferPoints(0, 0, bw, bh, c)}" fill="#09090b" stroke="#ffffff" stroke-width="1.5"/>
  <!-- Subtle manga corner diagonal slash accent -->
  <line x1="${bw - 9}" y1="4.5" x2="${bw - 4.5}" y2="9" stroke="#ffffff" stroke-width="1.3" opacity="0.45"/>
  <!-- Recessed dark icon slot divider -->
  <line x1="36" y1="6" x2="36" y2="${bh - 6}" stroke="#27272a" stroke-width="1.2"/>
  <!-- Crisp original vector logo (zero blur, 100% vector) -->
  <svg x="8" y="6.5" width="23" height="23" viewBox="0 0 256 256">${iconInner}</svg>
  <!-- Uppercase tracked manga label -->
  <text x="44" y="22.8" font-family="${FONT_MONO}" font-size="11.2" font-weight="800" letter-spacing="1.05" fill="#f4f4f5">${esc(label)}</text>
</svg>`
}

export const TECH_GROUPS = [
  {
    title: 'Languages',
    items: [
      { slug: 'html5', label: 'HTML5', iconFile: 'HTML.svg' },
      { slug: 'css3', label: 'CSS3', iconFile: 'CSS.svg' },
      { slug: 'javascript', label: 'JAVASCRIPT', iconFile: 'JavaScript.svg' },
      { slug: 'typescript', label: 'TYPESCRIPT', iconFile: 'TypeScript.svg' },
      { slug: 'php', label: 'PHP', iconFile: 'PHP-Dark.svg' },
      { slug: 'dart', label: 'DART', iconFile: 'Dart-Dark.svg' },
      { slug: 'python', label: 'PYTHON', iconFile: 'Python-Dark.svg' },
      { slug: 'rust', label: 'RUST', iconFile: 'Rust.svg' },
    ],
  },
  {
    title: 'Frameworks & Libraries',
    items: [
      { slug: 'react', label: 'REACT', iconFile: 'React-Dark.svg' },
      { slug: 'tailwindcss', label: 'TAILWIND', iconFile: 'TailwindCSS-Dark.svg' },
      { slug: 'flutter', label: 'FLUTTER', iconFile: 'Flutter-Dark.svg' },
      { slug: 'laravel', label: 'LARAVEL', iconFile: 'Laravel-Dark.svg' },
      { slug: 'nodejs', label: 'NODE.JS', iconFile: 'NodeJS-Dark.svg' },
      { slug: 'express', label: 'EXPRESS', iconFile: 'ExpressJS-Dark.svg' },
      { slug: 'vite', label: 'VITE', iconFile: 'Vite-Dark.svg' },
    ],
  },
  {
    title: 'Databases & Cloud',
    items: [
      { slug: 'postgresql', label: 'POSTGRESQL', iconFile: 'PostgreSQL-Dark.svg' },
      { slug: 'mysql', label: 'MYSQL', iconFile: 'MySQL-Dark.svg' },
      { slug: 'sqlite', label: 'SQLITE', iconFile: 'SQLite.svg' },
      { slug: 'nosql', label: 'NOSQL', iconFile: 'NoSQL-Dark.svg' },
      { slug: 'firebase', label: 'FIREBASE', iconFile: 'Firebase-Dark.svg' },
      { slug: 'supabase', label: 'SUPABASE', iconFile: 'Supabase-Dark.svg' },
      { slug: 'redis', label: 'REDIS', iconFile: 'Redis-Dark.svg' },
      { slug: 'docker', label: 'DOCKER', iconFile: 'Docker.svg' },
      { slug: 'kubernetes', label: 'KUBERNETES', iconFile: 'Kubernetes.svg' },
      { slug: 'nginx', label: 'NGINX', iconFile: 'Nginx.svg' },
      { slug: 'apache', label: 'APACHE', iconFile: 'Apache-Dark.svg' },
      { slug: 'cloudflare', label: 'CLOUDFLARE', iconFile: 'Cloudflare-Dark.svg' },
      { slug: 'vercel', label: 'VERCEL', iconFile: 'Vercel-Dark.svg' },
    ],
  },
  {
    title: 'OS, IoT & Workflow',
    items: [
      { slug: 'linux', label: 'LINUX', iconFile: 'Linux-Dark.svg' },
      { slug: 'ubuntu', label: 'UBUNTU', iconFile: 'Ubuntu-Dark.svg' },
      { slug: 'archlinux', label: 'ARCH LINUX', iconFile: 'Arch-Dark.svg' },
      { slug: 'debian', label: 'DEBIAN', iconFile: 'Debian-Dark.svg' },
      { slug: 'bash', label: 'BASH', iconFile: 'Bash-Dark.svg' },
      { slug: 'virtualbox', label: 'VIRTUALBOX', iconFile: 'VirtualBox-Dark.svg' },
      { slug: 'raspberrypi', label: 'RASPBERRY PI', iconFile: 'RaspberryPi-Dark.svg' },
      { slug: 'git', label: 'GIT', iconFile: 'Git.svg' },
      { slug: 'github', label: 'GITHUB', iconFile: 'Github-Dark.svg' },
      { slug: 'gitlab', label: 'GITLAB', iconFile: 'GitLab-Dark.svg' },
      { slug: 'vscode', label: 'VS CODE', iconFile: 'VSCode-Dark.svg' },
      { slug: 'figma', label: 'FIGMA', iconFile: 'Figma-Dark.svg' },
      { slug: 'postman', label: 'POSTMAN', iconFile: 'Postman.svg' },
      { slug: 'notion', label: 'NOTION', iconFile: 'Notion-Dark.svg' },
      { slug: 'trello', label: 'TRELLO', iconFile: 'Trello-Dark.svg' },
      { slug: 'jira', label: 'JIRA', iconFile: 'Jira-Dark.svg' },
    ],
  },
]

// Written in generateAllStatic() below

// ============================================================================
// 5. BESPOKE BLACK CLOVER MANGA CONNECT IDENTITY BUTTONS (4 buttons, NO WA!)
// ============================================================================
function renderConnectButton({ id, title, subtitle, iconSvg }) {
  const w = 164
  const h = 58
  const padS = 4
  const bw = w - padS
  const bh = h - padS
  const c = 9

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)} | ${esc(subtitle)}">
  <defs>
    <pattern id="ht-${id}" width="4" height="4" patternUnits="userSpaceOnUse">
      <circle cx="1.5" cy="1.5" r="0.85" fill="#09090b" opacity="0.28"/>
    </pattern>
  </defs>

  <!-- Hard offset manga panel shadow block (white + halftone texture so it pops!) -->
  <polygon points="${chamferPoints(padS, padS, bw, bh, c)}" fill="#ffffff" opacity="0.86"/>
  <polygon points="${chamferPoints(padS, padS, bw, bh, c)}" fill="url(#ht-${id})"/>

  <!-- Main Black Clover Grimoire obsidian panel -->
  <polygon points="${chamferPoints(0, 0, bw, bh, c)}" fill="#09090b" stroke="#ffffff" stroke-width="2" stroke-linejoin="miter"/>

  <!-- Subtle inner manga panel framing line -->
  <polygon points="${chamferPoints(4, 4, bw - 8, bh - 8, 6.5)}" fill="none" stroke="#ffffff" stroke-width="0.7" opacity="0.22"/>

  <!-- Dramatic slanted pure-white left icon compartment -->
  <polygon points="${c},1 46,1 37,${bh - 1} 1,${bh - 1} 1,${c}" fill="#ffffff"/>
  <!-- Manga double speed-slash accent beside divider -->
  <line x1="49.5" y1="5" x2="41.5" y2="${bh - 5}" stroke="#ffffff" stroke-width="1.3" opacity="0.35"/>

  <!-- Custom crisp dark icon centered in white compartment -->
  <g transform="translate(10, 15)" fill="none" stroke="#09090b" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
    ${iconSvg}
  </g>

  <!-- Tiny 5-Leaf Black Clover watermark tucked cleanly in top-right corner -->
  <g transform="translate(${bw - 11.5}, 12) scale(0.20)" fill="#ffffff" opacity="0.24">
    ${CLOVER_5_PATHS}
  </g>

  <!-- Primary bold uppercase title -->
  <text x="52" y="25.5" font-family="${FONT_SANS}" font-size="12.6" font-weight="800" letter-spacing="1.05" fill="#ffffff">${esc(title)}</text>
  <!-- Micro-label subtitle -->
  <text x="52" y="41.5" font-family="${FONT_MONO}" font-size="8.1" font-weight="700" letter-spacing="0.35" fill="#a1a1aa">${esc(subtitle)}</text>
</svg>`
}

const CONNECT_BUTTONS = [
  {
    id: 'portfolio',
    file: 'portfolio.svg',
    title: 'PORTFOLIO',
    subtitle: 'RAZIEFAFKAR.MY.ID',
    iconSvg: `<circle cx="12" cy="12" r="9.5"/><line x1="2.5" y1="12" x2="21.5" y2="12"/><path d="M12 2.5a14 14 0 0 1 0 19"/><path d="M12 2.5a14 14 0 0 0 0 19"/>`,
  },
  {
    id: 'jobstreet',
    file: 'jobstreet.svg',
    title: 'JOBSTREET',
    subtitle: 'CAREER PROFILE',
    iconSvg: `<rect x="2.5" y="7" width="19" height="13.5" rx="2"/><path d="M8.5 7V5a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v2"/><line x1="2.5" y1="12.5" x2="21.5" y2="12.5"/><line x1="10" y1="12.5" x2="14" y2="12.5" stroke-width="2.8"/>`,
  },
  {
    id: 'instagram',
    file: 'instagram.svg',
    title: 'INSTAGRAM',
    subtitle: '@RZIFAFKARR',
    iconSvg: `<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.3" cy="6.7" r="1.2" fill="#09090b" stroke="none"/>`,
  },
  {
    id: 'email',
    file: 'email.svg',
    title: 'EMAIL',
    subtitle: 'DIRECT MAIL',
    iconSvg: `<rect x="2.5" y="4.5" width="19" height="15" rx="2"/><polyline points="3,6 12,13 21,6"/>`,
  },
]

function generateAllStatic() {
  for (const s of INITIAL_STATS) {
    writeFileSync(resolve(ASSETS, 'stats', s.file), renderStatBadge(s), 'utf8')
  }
  for (const p of PROJECTS) {
    writeFileSync(resolve(ASSETS, 'projects', p.file), renderProjectBadge(p), 'utf8')
  }
  writeFileSync(resolve(ASSETS, 'grimoire-emblem.svg'), GRIMOIRE_EMBLEM_SVG, 'utf8')
  let techCount = 0
  for (const group of TECH_GROUPS) {
    for (const item of group.items) {
      writeFileSync(resolve(ASSETS, 'tech', `${item.slug}.svg`), renderTechMangaBadge(item), 'utf8')
      techCount++
    }
  }
  for (const btn of CONNECT_BUTTONS) {
    writeFileSync(resolve(ASSETS, 'buttons', btn.file), renderConnectButton(btn), 'utf8')
  }
  console.log(`Generated Black Clover manga SVGs: 4 stats, ${PROJECTS.length} projects, 1 grimoire emblem, ${techCount} tech badges, ${CONNECT_BUTTONS.length} connect buttons.`)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  generateAllStatic()
}
