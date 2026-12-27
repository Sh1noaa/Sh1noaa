import { writeFileSync, mkdirSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const OUT = resolve(__dirname, '..', 'assets')
const BADGES_OUT = resolve(OUT, 'badges')
mkdirSync(BADGES_OUT, { recursive: true })

const FONT_SANS = "'Segoe UI', -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif"
const FONT_MONO = "'JetBrains Mono', 'Cascadia Code', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

// Render a pixel-art bitmap matrix (each char maps to a hex color) on a crisp px grid
function renderPixelMatrix(matrix, x0, y0, px, palette) {
  const rects = []
  for (let row = 0; row < matrix.length; row++) {
    const line = matrix[row]
    let col = 0
    while (col < line.length) {
      const ch = line[col]
      const color = palette[ch]
      if (!color) {
        col++
        continue
      }
      // Run-length merge horizontal identical pixels to keep SVG super lightweight
      let run = 1
      while (col + run < line.length && line[col + run] === ch) run++
      rects.push(
        `<rect x="${x0 + col * px}" y="${y0 + row * px}" width="${run * px}" height="${px}" fill="${color}"/>`
      )
      col += run
    }
  }
  return rects.join('')
}

// 18x18 Pixel Crescent Moon bitmap (3 tones + subtle craters)
const MOON_BITMAP = [
  '......HHHHHH......',
  '....HHMMMMMMHH....',
  '...HMMMCMMMMMMH...',
  '..HMMCCMMMMSSMMH..',
  '..HMMMMMMMSS..SM..',
  '.HMMMMMCMMS....S..',
  '.HMMMMMMMS........',
  '.HMMMMMMS.........',
  '.HMMMMMMS.........',
  '.HMMMMMMS.........',
  '.HMMMMMMMS........',
  '.HMMMMMCMMS....S..',
  '..HMMMMMMMSS..SM..',
  '..HMMCCMMMMSSMMH..',
  '...HMMMCMMMMMMH...',
  '....HHMMMMMMHH....',
  '......HHHHHH......',
]

// Multi-tone stepped Pixel Clouds
const CLOUD_LARGE = [
  '........HHHH........',
  '......HHMMMMHH......',
  '....HHMMMMMMMMHH....',
  '..HHMMMMMMMMMMMMH...',
  '.HMMMMMMMMMMMMMMMS..',
  'HMMMMMMMMMMMMMMMMSS.',
  'SSSSSSSSSSSSSSSSSSSS',
]

const CLOUD_SMALL = [
  '....HHHH....',
  '..HHMMMMHH..',
  '.HMMMMMMMMM.',
  'HMMMMMMMMMMS',
  'SSSSSSSSSSSS',
]

// Stepped Pixel Mountain Skyline across 840px (using 4px steps)
function buildPixelMountains(w, baseY, isDark) {
  const farColor = isDark ? '#0D1E3A' : '#16325C'
  const nearColor = isDark ? '#142E57' : '#1E447A'
  const rimColor = isDark ? '#38BDF8' : '#7DD3FC'
  const step = 6

  // Deterministic smooth-stepped mountain elevation profile (higher on sides, valley in center like reference!)
  const farRects = []
  const nearRects = []
  const rimRects = []

  for (let x = 12; x < w - 12; x += step) {
    const nx = x / w
    // Twin mountain clusters on left & right + gentle low range across middle
    const leftPeak = Math.exp(-Math.pow((nx - 0.16) / 0.14, 2)) * 68
    const midLeft = Math.exp(-Math.pow((nx - 0.34) / 0.12, 2)) * 38
    const midRight = Math.exp(-Math.pow((nx - 0.68) / 0.13, 2)) * 46
    const rightPeak = Math.exp(-Math.pow((nx - 0.89) / 0.12, 2)) * 84
    const ripple = Math.sin(nx * 42) * 5 + Math.cos(nx * 23) * 4

    const hFar = Math.max(14, Math.round((leftPeak + midLeft + midRight + rightPeak + ripple + 16) / 4) * 4)
    const yFar = baseY - hFar
    farRects.push(`<rect x="${x}" y="${yFar}" width="${step}" height="${hFar}" fill="${farColor}"/>`)

    const nLeft = Math.exp(-Math.pow((nx - 0.1) / 0.12, 2)) * 54
    const nMid = Math.exp(-Math.pow((nx - 0.27) / 0.11, 2)) * 32
    const nMid2 = Math.exp(-Math.pow((nx - 0.72) / 0.11, 2)) * 44
    const nRight = Math.exp(-Math.pow((nx - 0.93) / 0.1, 2)) * 64
    const nRip = Math.cos(nx * 54) * 4
    const hNear = Math.max(10, Math.round((nLeft + nMid + nMid2 + nRight + nRip + 12) / 4) * 4)
    const yNear = baseY - hNear
    nearRects.push(`<rect x="${x}" y="${yNear}" width="${step}" height="${hNear}" fill="${nearColor}"/>`)
    rimRects.push(`<rect x="${x}" y="${yNear}" width="${step}" height="3" fill="${rimColor}" opacity="0.55"/>`)
  }

  return `<g shape-rendering="crispEdges">${farRects.join('')}${nearRects.join('')}${rimRects.join('')}</g>`
}

// Stepped Pixel City Buildings (Left & Right clusters with blinking pixel windows!)
function buildPixelCity(baseY, isDark) {
  const bFill = isDark ? '#050A14' : '#081224'
  const bEdge = isDark ? '#1E3A5F' : '#2563EB'
  const winLit = '#7DD3FC'
  const winDim = '#1D4ED8'
  const winBright = '#E0F2FE'

  const buildings = [
    // Left skyline cluster
    { x: 18, w: 30, h: 52, spire: false, cols: 3, rows: 5 },
    { x: 52, w: 24, h: 72, spire: true, cols: 2, rows: 7 },
    { x: 80, w: 34, h: 46, spire: false, cols: 3, rows: 4 },
    { x: 118, w: 22, h: 60, spire: false, cols: 2, rows: 6 },
    { x: 144, w: 28, h: 36, spire: false, cols: 3, rows: 3 },
    { x: 176, w: 20, h: 28, spire: false, cols: 2, rows: 2 },
    // Center-low subtle skyline silhouette
    { x: 382, w: 24, h: 24, spire: false, cols: 2, rows: 2 },
    { x: 422, w: 28, h: 30, spire: false, cols: 3, rows: 3 },
    { x: 454, w: 22, h: 22, spire: false, cols: 2, rows: 2 },
    // Right skyline cluster
    { x: 644, w: 22, h: 34, spire: false, cols: 2, rows: 3 },
    { x: 670, w: 28, h: 50, spire: false, cols: 3, rows: 5 },
    { x: 702, w: 24, h: 76, spire: true, cols: 2, rows: 7 },
    { x: 730, w: 34, h: 62, spire: false, cols: 3, rows: 6 },
    { x: 768, w: 26, h: 48, spire: false, cols: 2, rows: 4 },
    { x: 798, w: 24, h: 64, spire: false, cols: 2, rows: 6 },
  ]

  const parts = []
  let winIdx = 0

  for (const b of buildings) {
    const y = baseY - b.h
    if (b.spire) {
      parts.push(`<rect x="${b.x + Math.floor(b.w / 2) - 2}" y="${y - 14}" width="4" height="14" fill="${bFill}"/>`)
      parts.push(`<rect x="${b.x + Math.floor(b.w / 2) - 4}" y="${y - 4}" width="8" height="4" fill="${bEdge}"/>`)
    }
    parts.push(`<rect x="${b.x}" y="${y}" width="${b.w}" height="${b.h}" fill="${bFill}"/>`)
    parts.push(`<rect x="${b.x}" y="${y}" width="${b.w}" height="2" fill="${bEdge}" opacity="0.8"/>`)

    const gapX = Math.floor((b.w - b.cols * 4) / (b.cols + 1))
    for (let r = 0; r < b.rows; r++) {
      for (let c = 0; c < b.cols; c++) {
        winIdx++
        // Deterministic organic window lighting pattern
        const hash = (winIdx * 37 + b.x * 13) % 11
        if (hash === 0 || hash === 4 || hash === 8) continue
        const wx = b.x + gapX + c * (4 + gapX)
        const wy = y + 7 + r * 8
        if (wy + 4 >= baseY - 2) continue

        let cls = ''
        let color = winLit
        if (hash === 1 || hash === 6) {
          cls = ' class="w1"'
          color = winBright
        } else if (hash === 2 || hash === 9) {
          cls = ' class="w2"'
          color = winLit
        } else if (hash === 5) {
          cls = ' class="w3"'
          color = winBright
        } else {
          color = hash % 2 === 0 ? winLit : winDim
        }
        parts.push(`<rect${cls} x="${wx}" y="${wy}" width="4" height="4" fill="${color}"/>`)
      }
    }
  }

  return `<g shape-rendering="crispEdges">${parts.join('')}</g>`
}

// =========================================================================
// 1. ANIMATED BLUE PIXEL-ART HERO BANNER (Dark & Light Adaptive)
// =========================================================================
function buildPixelHero(theme) {
  const isDark = theme === 'dark'
  const w = 840
  const h = 294

  const skyTop = isDark ? '#060C18' : '#0B1A33'
  const skyMid = isDark ? '#0B1930' : '#122B52'
  const skyBot = isDark ? '#12294D' : '#1C3F73'
  const frameStroke = isDark ? '#38BDF8' : '#60A5FA'
  const frameOuter = isDark ? '#1E3A5F' : '#CBD5E1'
  const pillBg = isDark ? '#071122' : '#0A182E'

  const moonPalette = {
    H: '#E0F2FE',
    M: '#7DD3FC',
    C: '#38BDF8',
    S: '#0284C7',
  }

  const cloudPalette = {
    H: isDark ? '#60A5FA' : '#93C5FD',
    M: isDark ? '#1D4ED8' : '#2563EB',
    S: isDark ? '#0F254A' : '#1E3A8A',
  }

  // Twinkling pixel stars coordinates
  const stars = [
    { x: 56, y: 42, s: 3, c: 's1' },
    { x: 112, y: 74, s: 2, c: 's2' },
    { x: 162, y: 34, s: 3, c: 's3' },
    { x: 220, y: 58, s: 2, c: 's1' },
    { x: 310, y: 28, s: 2, c: 's2' },
    { x: 525, y: 34, s: 3, c: 's3' },
    { x: 590, y: 52, s: 2, c: 's1' },
    { x: 642, y: 28, s: 3, c: 's2' },
    { x: 688, y: 120, s: 2, c: 's3' },
    { x: 774, y: 138, s: 3, c: 's1' },
    { x: 136, y: 132, s: 2, c: 's2' },
    { x: 86, y: 152, s: 3, c: 's3' },
  ]

  const techPills = ['TypeScript', 'React', 'Flutter', 'Laravel', 'Python']
  const pillW = 74
  const pillGap = 10
  const pillsTotalW = techPills.length * pillW + (techPills.length - 1) * pillGap
  const pillsStartX = (w - pillsTotalW) / 2

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Razief Afkar Rusli | Full-Stack Developer and IoT Enthusiast">
  <defs>
    <linearGradient id="sky-${theme}" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="${skyTop}"/>
      <stop offset="58%" stop-color="${skyMid}"/>
      <stop offset="100%" stop-color="${skyBot}"/>
    </linearGradient>
    <radialGradient id="moonHalo-${theme}" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.34"/>
      <stop offset="55%" stop-color="#38BDF8" stop-opacity="0.1"/>
      <stop offset="100%" stop-color="#38BDF8" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="accentLine-${theme}" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#38BDF8" stop-opacity="0"/>
      <stop offset="50%" stop-color="#7DD3FC" stop-opacity="0.85"/>
      <stop offset="100%" stop-color="#38BDF8" stop-opacity="0"/>
    </linearGradient>
    <clipPath id="heroClip-${theme}">
      <rect x="8" y="8" width="${w - 16}" height="${h - 16}" rx="12"/>
    </clipPath>
    <filter id="blueGlow-${theme}" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="2.8" result="blur"/>
      <feMerge>
        <feMergeNode in="blur"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>
  </defs>

  <style>
    .cmd { font-family: ${FONT_MONO}; font-size: 11px; font-weight: 600; fill: #7DD3FC; letter-spacing: 0.6px; }
    .nameWhite { font-family: ${FONT_SANS}; font-size: 31px; font-weight: 800; fill: #F8FAFC; letter-spacing: 2.2px; }
    .nameBlue { font-family: ${FONT_SANS}; font-size: 31px; font-weight: 800; fill: #38BDF8; letter-spacing: 2.2px; }
    .sub { font-family: ${FONT_MONO}; font-size: 10.5px; font-weight: 600; fill: #BAE6FD; letter-spacing: 3px; }
    .barTxt { font-family: ${FONT_SANS}; font-size: 11px; font-weight: 600; fill: #E2E8F0; }
    .chipTxt { font-family: ${FONT_MONO}; font-size: 10.5px; font-weight: 600; fill: #E0F2FE; }

    @keyframes twinkle {
      0%, 100% { opacity: 0.95; }
      50% { opacity: 0.2; }
    }
    @keyframes cloudSlow {
      0%, 100% { transform: translateX(0px); }
      50% { transform: translateX(14px); }
    }
    @keyframes cloudRev {
      0%, 100% { transform: translateX(0px); }
      50% { transform: translateX(-12px); }
    }
    @keyframes winBlink {
      0%, 42%, 100% { opacity: 1; }
      48%, 74% { opacity: 0.18; }
    }
    @keyframes cursorBlink {
      0%, 49% { opacity: 1; }
      50%, 100% { opacity: 0; }
    }
    @keyframes moonBreathe {
      0%, 100% { opacity: 0.85; }
      50% { opacity: 0.45; }
    }
    @keyframes shootStar {
      0%, 76% { transform: translate(0px, 0px); opacity: 0; }
      79% { opacity: 1; }
      92% { transform: translate(-150px, 68px); opacity: 0; }
      100% { transform: translate(-150px, 68px); opacity: 0; }
    }

    .s1 { animation: twinkle 2.8s ease-in-out infinite 0s; }
    .s2 { animation: twinkle 3.6s ease-in-out infinite 1.1s; }
    .s3 { animation: twinkle 4.2s ease-in-out infinite 2.1s; }
    .cl1 { animation: cloudSlow 9s ease-in-out infinite; }
    .cl2 { animation: cloudRev 11s ease-in-out infinite; }
    .cl3 { animation: cloudSlow 13s ease-in-out infinite 2s; }
    .w1 { animation: winBlink 4.8s steps(2) infinite 0s; }
    .w2 { animation: winBlink 6.4s steps(2) infinite 1.8s; }
    .w3 { animation: winBlink 5.6s steps(2) infinite 3.1s; }
    .cur { animation: cursorBlink 1.1s steps(2) infinite; }
    .mhalo { animation: moonBreathe 5s ease-in-out infinite; }
    .shooter { animation: shootStar 7.5s linear infinite; }
  </style>

  <!-- Outer Subtle Card Backplate -->
  <rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="16" fill="${skyTop}" stroke="${frameOuter}" stroke-width="1.2"/>

  <!-- Clipped Pixel Art Night Scene -->
  <g clip-path="url(#heroClip-${theme})">
    <rect x="8" y="8" width="${w - 16}" height="${h - 16}" fill="url(#sky-${theme})"/>

    <!-- Twinkling Pixel Stars -->
    <g shape-rendering="crispEdges">
      ${stars
        .map(
          (st) =>
            `<rect class="${st.c}" x="${st.x}" y="${st.y}" width="${st.s}" height="${st.s}" fill="#BAE6FD"/>`
        )
        .join('\n      ')}
      <!-- Crisp Pixel Cross Sparkles -->
      <g class="s1" fill="#E0F2FE">
        <rect x="190" y="96" width="2" height="8"/><rect x="187" y="99" width="8" height="2"/>
      </g>
      <g class="s3" fill="#7DD3FC">
        <rect x="652" y="86" width="2" height="8"/><rect x="649" y="89" width="8" height="2"/>
      </g>
    </g>

    <!-- Animated Pixel Shooting Star -->
    <g class="shooter" shape-rendering="crispEdges">
      <rect x="612" y="24" width="10" height="3" fill="#E0F2FE"/>
      <rect x="622" y="21" width="12" height="2" fill="#7DD3FC" opacity="0.75"/>
      <rect x="634" y="18" width="14" height="2" fill="#38BDF8" opacity="0.4"/>
    </g>

    <!-- Pixel Crescent Moon + Breathing Blue Halo (Top Right) -->
    <circle cx="722" cy="64" r="64" fill="url(#moonHalo-${theme})" class="mhalo"/>
    <g shape-rendering="crispEdges">
      ${renderPixelMatrix(MOON_BITMAP, 686, 26, 4, moonPalette)}
    </g>

    <!-- Drifting Pixel Clouds -->
    <g class="cl1" shape-rendering="crispEdges" opacity="0.9">
      ${renderPixelMatrix(CLOUD_LARGE, 24, 114, 4, cloudPalette)}
    </g>
    <g class="cl2" shape-rendering="crispEdges" opacity="0.92">
      ${renderPixelMatrix(CLOUD_LARGE, 694, 78, 4, cloudPalette)}
    </g>
    <g class="cl3" shape-rendering="crispEdges" opacity="0.82">
      ${renderPixelMatrix(CLOUD_SMALL, 610, 26, 3, cloudPalette)}
    </g>

    <!-- Pixel Mountains & Foreground Blinking Pixel City Skyline -->
    ${buildPixelMountains(w, h - 8, isDark)}
    ${buildPixelCity(h - 8, isDark)}
  </g>

  <!-- Ornate Double Pixel Frame Border (Exact Reference Corner Detail in Blue) -->
  <rect x="8" y="8" width="${w - 16}" height="${h - 16}" rx="12" fill="none" stroke="${frameStroke}" stroke-opacity="0.78" stroke-width="1.5"/>
  <rect x="12" y="12" width="${w - 24}" height="${h - 24}" rx="9" fill="none" stroke="${frameStroke}" stroke-opacity="0.22" stroke-width="1"/>
  <!-- Corner Pixel Notches -->
  <g shape-rendering="crispEdges" fill="#7DD3FC">
    <rect x="11" y="11" width="6" height="2"/><rect x="11" y="11" width="2" height="6"/>
    <rect x="${w - 17}" y="11" width="6" height="2"/><rect x="${w - 13}" y="11" width="2" height="6"/>
    <rect x="11" y="${h - 13}" width="6" height="2"/><rect x="11" y="${h - 17}" width="2" height="6"/>
    <rect x="${w - 17}" y="${h - 13}" width="6" height="2"/><rect x="${w - 13}" y="${h - 17}" width="2" height="6"/>
  </g>

  <!-- CENTER IDENTITY CONTENT (Mirrors Reference Composition Exactly) -->
  <!-- 1. Prompt Line -->
  <text x="224" y="54" class="cmd">&gt; hello_world();<tspan class="cur">_</tspan></text>

  <!-- 2. Vertical Accent Bar + 2-Tone Bold Name -->
  <rect x="212" y="64" width="3.5" height="32" rx="1.5" fill="#38BDF8" filter="url(#blueGlow-${theme})"/>
  <text x="228" y="91" class="nameWhite">RAZIEF AFKAR <tspan class="nameBlue" filter="url(#blueGlow-${theme})">RUSLI</tspan></text>

  <!-- 3. Flanking Lines + Discipline Subtitle -->
  <line x1="184" y1="112" x2="232" y2="112" stroke="url(#accentLine-${theme})" stroke-width="1.2"/>
  <text x="${w / 2}" y="116" text-anchor="middle" class="sub">FULL-STACK DEVELOPER · IOT ENTHUSIAST</text>
  <line x1="608" y1="112" x2="656" y2="112" stroke="url(#accentLine-${theme})" stroke-width="1.2"/>

  <!-- 4. Single Rounded Focus Pill Bar (4 Pixel Icons + Dividers) -->
  <g transform="translate(124, 134)">
    <rect x="0" y="0" width="592" height="34" rx="10" fill="${pillBg}" fill-opacity="0.86" stroke="#38BDF8" stroke-opacity="0.52" stroke-width="1.2"/>

    <!-- Item 1: Web & Backend -->
    <g transform="translate(16, 10)" shape-rendering="crispEdges" fill="#38BDF8">
      <rect x="0" y="5" width="2" height="4"/><rect x="2" y="3" width="2" height="2"/><rect x="2" y="9" width="2" height="2"/>
      <rect x="10" y="5" width="2" height="4"/><rect x="8" y="3" width="2" height="2"/><rect x="8" y="9" width="2" height="2"/>
      <rect x="5" y="2" width="2" height="10"/>
    </g>
    <text x="36" y="21" class="barTxt">Web &amp; Backend</text>
    <line x1="142" y1="8" x2="142" y2="26" stroke="#38BDF8" stroke-opacity="0.32" stroke-width="1"/>

    <!-- Item 2: Mobile Flutter -->
    <g transform="translate(156, 9)" shape-rendering="crispEdges" fill="#38BDF8">
      <rect x="2" y="0" width="8" height="14"/><rect x="4" y="2" width="4" height="8" fill="${pillBg}"/><rect x="5" y="11" width="2" height="2" fill="#E0F2FE"/>
    </g>
    <text x="176" y="21" class="barTxt">Mobile Flutter</text>
    <line x1="278" y1="8" x2="278" y2="26" stroke="#38BDF8" stroke-opacity="0.32" stroke-width="1"/>

    <!-- Item 3: Raspberry Pi IoT -->
    <g transform="translate(292, 9)" shape-rendering="crispEdges" fill="#38BDF8">
      <rect x="2" y="2" width="10" height="10"/><rect x="4" y="4" width="6" height="6" fill="${pillBg}"/><rect x="6" y="6" width="2" height="2" fill="#E0F2FE"/>
      <rect x="4" y="0" width="2" height="2"/><rect x="8" y="0" width="2" height="2"/>
      <rect x="4" y="12" width="2" height="2"/><rect x="8" y="12" width="2" height="2"/>
      <rect x="0" y="4" width="2" height="2"/><rect x="0" y="8" width="2" height="2"/>
      <rect x="12" y="4" width="2" height="2"/><rect x="12" y="8" width="2" height="2"/>
    </g>
    <text x="314" y="21" class="barTxt">IoT · Raspberry Pi</text>
    <line x1="440" y1="8" x2="440" y2="26" stroke="#38BDF8" stroke-opacity="0.32" stroke-width="1"/>

    <!-- Item 4: Web Security -->
    <g transform="translate(456, 9)" shape-rendering="crispEdges" fill="#38BDF8">
      <rect x="2" y="1" width="8" height="2"/><rect x="1" y="3" width="10" height="6"/><rect x="2" y="9" width="8" height="2"/><rect x="4" y="11" width="4" height="2"/>
      <rect x="5" y="5" width="2" height="4" fill="${pillBg}"/>
    </g>
    <text x="476" y="21" class="barTxt">Web Security</text>
  </g>

  <!-- 5. Compact 5-Language Pill Row Inside Banner -->
  ${techPills
    .map((lang, idx) => {
      const px = pillsStartX + idx * (pillW + pillGap)
      return `<g transform="translate(${px.toFixed(1)}, 182)">
    <rect x="0" y="0" width="${pillW}" height="24" rx="6" fill="${pillBg}" fill-opacity="0.88" stroke="#60A5FA" stroke-opacity="0.58" stroke-width="1.1"/>
    <text x="${pillW / 2}" y="15.5" text-anchor="middle" class="chipTxt">${esc(lang)}</text>
  </g>`
    })
    .join('\n  ')}
</svg>`

  writeFileSync(resolve(OUT, `header-${theme}.svg`), svg, 'utf8')
}

// =========================================================================
// 2. TWO-TONE BLUE INFO & CONNECT BADGES (Matching Reference Bottom Rows)
// =========================================================================
function buildTwoToneBadge({ file, left, right, iconPath = null, rightBg = '#2563EB' }) {
  const iconOffset = iconPath ? 18 : 0
  const leftW = Math.round(left.length * 6.9) + 18 + iconOffset
  const rightW = Math.round(right.length * 6.9) + 18
  const w = leftW + rightW
  const h = 26

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(left)}: ${esc(right)}">
  <defs>
    <clipPath id="r-${file.replace(/[^a-z0-9]/gi, '')}">
      <rect width="${w}" height="${h}" rx="4"/>
    </clipPath>
  </defs>
  <g clip-path="url(#r-${file.replace(/[^a-z0-9]/gi, '')})">
    <rect x="0" y="0" width="${leftW}" height="${h}" fill="#161B22"/>
    <rect x="${leftW}" y="0" width="${rightW}" height="${h}" fill="${rightBg}"/>
  </g>
  <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="4" fill="none" stroke="#30363D" stroke-width="1"/>
  ${
    iconPath
      ? `<g transform="translate(8, 6.5) scale(0.54)" fill="none" stroke="#E2E8F0" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${iconPath}</g>`
      : ''
  }
  <text x="${(iconOffset + (leftW - iconOffset) / 2).toFixed(1)}" y="16.5" text-anchor="middle" font-family="${FONT_SANS}" font-size="11" font-weight="600" fill="#E2E8F0">${esc(left)}</text>
  <text x="${(leftW + rightW / 2).toFixed(1)}" y="16.5" text-anchor="middle" font-family="${FONT_SANS}" font-size="11" font-weight="700" fill="#FFFFFF">${esc(right)}</text>
</svg>`

  writeFileSync(resolve(BADGES_OUT, file), svg, 'utf8')
}

buildPixelHero('dark')
buildPixelHero('light')

// Row 1: Info pills directly below pixel hero (Blue accent, pure programming!)
buildTwoToneBadge({ file: 'info-focus.svg', left: 'Focus', right: 'Full-Stack & Mobile', rightBg: '#2563EB' })
buildTwoToneBadge({ file: 'info-iot.svg', left: 'IoT', right: 'Raspberry Pi Enthusiast', rightBg: '#0284C7' })
buildTwoToneBadge({ file: 'info-mindset.svg', left: 'Mindset', right: 'Code · Build · Secure', rightBg: '#1D4ED8' })

// Row 2: Clickable connect pills directly below Row 1 (including JobStreet!)
buildTwoToneBadge({
  file: 'link-portfolio.svg',
  left: 'Portfolio',
  right: 'Visit',
  rightBg: '#0284C7',
  iconPath: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a13 13 0 0 1 0 18M12 3a13 13 0 0 0 0 18"/>',
})
buildTwoToneBadge({
  file: 'link-jobstreet.svg',
  left: 'JobStreet',
  right: 'Profile',
  rightBg: '#2563EB',
  iconPath: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
})
buildTwoToneBadge({
  file: 'link-instagram.svg',
  left: 'Instagram',
  right: 'Connect',
  rightBg: '#1D4ED8',
  iconPath: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="#E2E8F0" stroke="none"/>',
})
buildTwoToneBadge({
  file: 'link-whatsapp.svg',
  left: 'WhatsApp',
  right: 'Chat',
  rightBg: '#0369A1',
  iconPath: '<path d="M21 11.5a8.5 8.5 0 0 1-12.7 7.4L3 20.5l1.6-4.7A8.5 8.5 0 1 1 21 11.5Z"/>',
})
buildTwoToneBadge({
  file: 'link-email.svg',
  left: 'Email',
  right: 'Contact',
  rightBg: '#2563EB',
  iconPath: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
})

console.log('Generated animated blue pixel hero SVGs and 8 two-tone blue badges')
