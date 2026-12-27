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

// 18x17 Detailed Pixel Crescent Moon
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

// Layered Multi-Tone Pixel Clouds
const CLOUD_LARGE = [
  '........HHHH........',
  '......HHMMMMHH......',
  '....HHMMMMMMMMHH....',
  '..HHMMMMMMMMMMMMH...',
  '.HMMMMMMMMMMMMMMMS..',
  'HMMMMMMMMMMMMMMMMSS.',
  'SSSSSSSSSSSSSSSSSSSS',
]

const CLOUD_MEDIUM = [
  '......HHHH......',
  '....HHMMMMHH....',
  '..HHMMMMMMMMH...',
  '.HMMMMMMMMMMMS..',
  'SSSSSSSSSSSSSSSS',
]

const CLOUD_SMALL = [
  '....HHHH....',
  '..HHMMMMHH..',
  '.HMMMMMMMMM.',
  'HMMMMMMMMMMS',
  'SSSSSSSSSSSS',
]

// Tiny 9x4 Pixel Drone gliding quietly in the upper sky
const PIXEL_DRONE = [
  '..HH.....',
  'MMMMMMH..',
  '.SSSSMMM.',
  '...CC....',
]

// Stepped Pixel Aurora Curtains across the night sky
function buildPixelAurora(w, isDark) {
  const bands = []
  const step = 12
  for (let x = 24; x < w - 24; x += step) {
    const nx = x / w
    const wave = Math.sin(nx * 11.5) * 16 + Math.cos(nx * 6.2) * 10
    const y = Math.round((34 + wave) / 4) * 4
    const h = Math.round((26 + Math.sin(nx * 19) * 10) / 4) * 4
    const col = x % 24 === 0 ? '#38BDF8' : '#2563EB'
    const op = isDark ? (x % 36 === 0 ? '0.11' : '0.06') : (x % 36 === 0 ? '0.15' : '0.08')
    bands.push(`<rect x="${x}" y="${y}" width="${step - 2}" height="${h}" fill="${col}" opacity="${op}"/>`)
  }
  return `<g class="aurora" shape-rendering="crispEdges">${bands.join('')}</g>`
}

// Stepped Pixel Mountains
function buildPixelMountains(w, baseY, isDark) {
  const farColor = isDark ? '#0D1E3A' : '#16325C'
  const nearColor = isDark ? '#142E57' : '#1E447A'
  const rimColor = isDark ? '#38BDF8' : '#7DD3FC'
  const step = 6

  const farRects = []
  const nearRects = []
  const rimRects = []

  for (let x = 12; x < w - 12; x += step) {
    const nx = x / w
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
    rimRects.push(`<rect x="${x}" y="${yNear}" width="${step}" height="3" fill="${rimColor}" opacity="0.58"/>`)
  }

  return `<g shape-rendering="crispEdges">${farRects.join('')}${nearRects.join('')}${rimRects.join('')}</g>`
}

// Living Pixel City Skyline (blinking windows + pulsing tower beacons + street traffic)
function buildPixelCity(baseY, isDark) {
  const bFill = isDark ? '#050A14' : '#081224'
  const bEdge = isDark ? '#1E3A5F' : '#2563EB'
  const winLit = '#7DD3FC'
  const winDim = '#1D4ED8'
  const winBright = '#E0F2FE'
  const winCyan = '#38BDF8'

  const buildings = [
    // Left skyline cluster
    { x: 18, w: 30, h: 54, spire: false, cols: 3, rows: 5 },
    { x: 52, w: 24, h: 74, spire: true, beacon: 'b1', cols: 2, rows: 7 },
    { x: 80, w: 34, h: 48, spire: false, cols: 3, rows: 4 },
    { x: 118, w: 22, h: 62, spire: true, beacon: 'b2', cols: 2, rows: 6 },
    { x: 144, w: 28, h: 38, spire: false, cols: 3, rows: 3 },
    { x: 176, w: 20, h: 30, spire: false, cols: 2, rows: 2 },
    // Center-low skyline silhouette
    { x: 368, w: 22, h: 24, spire: false, cols: 2, rows: 2 },
    { x: 404, w: 28, h: 30, spire: false, cols: 3, rows: 3 },
    { x: 446, w: 24, h: 22, spire: false, cols: 2, rows: 2 },
    // Right skyline cluster
    { x: 642, w: 22, h: 36, spire: false, cols: 2, rows: 3 },
    { x: 668, w: 28, h: 52, spire: false, cols: 3, rows: 5 },
    { x: 700, w: 24, h: 78, spire: true, beacon: 'b3', cols: 2, rows: 7 },
    { x: 728, w: 34, h: 64, spire: false, cols: 3, rows: 6 },
    { x: 766, w: 26, h: 50, spire: false, cols: 2, rows: 4 },
    { x: 796, w: 26, h: 66, spire: true, beacon: 'b1', cols: 2, rows: 6 },
  ]

  const parts = []
  let winIdx = 0

  for (const b of buildings) {
    const y = baseY - b.h
    if (b.spire) {
      const sx = b.x + Math.floor(b.w / 2) - 2
      parts.push(`<rect x="${sx}" y="${y - 14}" width="4" height="14" fill="${bFill}"/>`)
      parts.push(`<rect x="${sx - 2}" y="${y - 4}" width="8" height="4" fill="${bEdge}"/>`)
      // Pulsing aviation radio tower beacon
      parts.push(`<rect class="${b.beacon}" x="${sx - 2}" y="${y - 18}" width="8" height="8" fill="#38BDF8" opacity="0.28"/>`)
      parts.push(`<rect class="${b.beacon}" x="${sx}" y="${y - 16}" width="4" height="4" fill="#E0F2FE"/>`)
    }
    parts.push(`<rect x="${b.x}" y="${y}" width="${b.w}" height="${b.h}" fill="${bFill}"/>`)
    parts.push(`<rect x="${b.x}" y="${y}" width="${b.w}" height="2" fill="${bEdge}" opacity="0.85"/>`)

    const gapX = Math.floor((b.w - b.cols * 4) / (b.cols + 1))
    for (let r = 0; r < b.rows; r++) {
      for (let c = 0; c < b.cols; c++) {
        winIdx++
        const hash = (winIdx * 37 + b.x * 13) % 13
        if (hash === 0 || hash === 7) continue
        const wx = b.x + gapX + c * (4 + gapX)
        const wy = y + 7 + r * 8
        if (wy + 4 >= baseY - 6) continue

        let cls = ''
        let color = winLit
        if (hash === 1 || hash === 8) {
          cls = ' class="w1"'
          color = winBright
        } else if (hash === 2 || hash === 9) {
          cls = ' class="w2"'
          color = winCyan
        } else if (hash === 3 || hash === 10) {
          cls = ' class="w3"'
          color = winBright
        } else if (hash === 4) {
          cls = ' class="w4"'
          color = winLit
        } else if (hash === 5) {
          cls = ' class="w5"'
          color = winCyan
        } else {
          color = hash % 2 === 0 ? winLit : winDim
        }
        parts.push(`<rect${cls} x="${wx}" y="${wy}" width="4" height="4" fill="${color}"/>`)
      }
    }
  }

  // Bottom pixel boulevard strip + animated city headlight/taillight streaks
  parts.push(`<rect x="8" y="${baseY - 4}" width="824" height="4" fill="#030712"/>`)
  parts.push(`<rect x="8" y="${baseY - 5}" width="824" height="1" fill="#1E3A5F" opacity="0.8"/>`)

  return `<g shape-rendering="crispEdges">${parts.join('')}</g>`
}

// =========================================================================
// 1. SUPER-ANIMATED LIVING BLUE PIXEL-ART HERO BANNER (Dark & Light)
// =========================================================================
function buildPixelHero(theme) {
  const isDark = theme === 'dark'
  const w = 840
  const h = 300

  const skyTop = isDark ? '#050B16' : '#0A1931'
  const skyMid = isDark ? '#0A182F' : '#112A50'
  const skyBot = isDark ? '#12294D' : '#1C3F73'
  const frameStroke = isDark ? '#38BDF8' : '#60A5FA'
  const frameOuter = isDark ? '#1E3A5F' : '#CBD5E1'
  const pillBg = isDark ? '#071122' : '#0A182E'

  const moonPalette = { H: '#E0F2FE', M: '#7DD3FC', C: '#38BDF8', S: '#0284C7' }
  const cloudPalette = {
    H: isDark ? '#60A5FA' : '#93C5FD',
    M: isDark ? '#1D4ED8' : '#2563EB',
    S: isDark ? '#0F254A' : '#1E3A8A',
  }
  const dronePalette = { H: '#E0F2FE', M: '#38BDF8', S: '#1D4ED8', C: '#7DD3FC' }

  // 26 Twinkling Pixel Stars across the sky
  const stars = [
    { x: 36, y: 26, s: 2, c: 's1' }, { x: 64, y: 46, s: 3, c: 's2' }, { x: 96, y: 28, s: 2, c: 's3' },
    { x: 124, y: 74, s: 2, c: 's4' }, { x: 158, y: 36, s: 3, c: 's5' }, { x: 194, y: 24, s: 2, c: 's1' },
    { x: 246, y: 30, s: 2, c: 's2' }, { x: 312, y: 24, s: 2, c: 's3' }, { x: 386, y: 22, s: 2, c: 's4' },
    { x: 468, y: 26, s: 2, c: 's5' }, { x: 528, y: 34, s: 3, c: 's1' }, { x: 572, y: 54, s: 2, c: 's2' },
    { x: 604, y: 26, s: 2, c: 's3' }, { x: 646, y: 30, s: 3, c: 's4' }, { x: 668, y: 66, s: 2, c: 's5' },
    { x: 684, y: 126, s: 2, c: 's1' }, { x: 778, y: 138, s: 3, c: 's2' }, { x: 804, y: 42, s: 2, c: 's3' },
    { x: 808, y: 98, s: 2, c: 's4' }, { x: 138, y: 134, s: 2, c: 's5' }, { x: 82, y: 156, s: 3, c: 's1' },
    { x: 46, y: 96, s: 2, c: 's2' }, { x: 240, y: 122, s: 2, c: 's3' }, { x: 598, y: 118, s: 2, c: 's4' },
    { x: 304, y: 224, s: 2, c: 's5' }, { x: 536, y: 220, s: 2, c: 's1' },
  ]

  // 10 Floating Pixel Fireflies / Data Embers rising softly from the city skyline
  const fireflies = [
    { x: 68, y: 220, c: 'ff1' },
    { x: 132, y: 232, c: 'ff2' },
    { x: 204, y: 246, c: 'ff3' },
    { x: 288, y: 252, c: 'ff4' },
    { x: 364, y: 256, c: 'ff1' },
    { x: 478, y: 254, c: 'ff2' },
    { x: 562, y: 248, c: 'ff3' },
    { x: 632, y: 238, c: 'ff4' },
    { x: 716, y: 218, c: 'ff1' },
    { x: 786, y: 228, c: 'ff2' },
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
      <stop offset="56%" stop-color="${skyMid}"/>
      <stop offset="100%" stop-color="${skyBot}"/>
    </linearGradient>
    <radialGradient id="moonHalo-${theme}" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.38"/>
      <stop offset="55%" stop-color="#38BDF8" stop-opacity="0.12"/>
      <stop offset="100%" stop-color="#38BDF8" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="accentLine-${theme}" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#38BDF8" stop-opacity="0"/>
      <stop offset="50%" stop-color="#7DD3FC" stop-opacity="0.9"/>
      <stop offset="100%" stop-color="#38BDF8" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="glint-${theme}" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#38BDF8" stop-opacity="0"/>
      <stop offset="50%" stop-color="#E0F2FE" stop-opacity="0.95"/>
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
    .mCmd { font-family: ${FONT_MONO}; font-size: 18px; font-weight: 700; fill: #7DD3FC; letter-spacing: 0.8px; }
    .mNameW { font-family: ${FONT_SANS}; font-size: 46px; font-weight: 800; fill: #F8FAFC; letter-spacing: 2px; }
    .mNameB { font-family: ${FONT_SANS}; font-size: 46px; font-weight: 800; fill: #38BDF8; letter-spacing: 2px; }
    .mSub { font-family: ${FONT_MONO}; font-size: 18px; font-weight: 700; fill: #BAE6FD; letter-spacing: 2.2px; }
    .mChip { font-family: ${FONT_MONO}; font-size: 16.5px; font-weight: 700; fill: #E0F2FE; }

    .mobile-ui { display: none; }
    @media (max-width: 520px) {
      .desktop-ui { display: none; }
      .mobile-ui { display: inline; }
    }

    @keyframes twinkle { 0%, 100% { opacity: 0.96; } 50% { opacity: 0.14; } }
    @keyframes sparklePop { 0%, 100% { opacity: 0.95; transform: scale(1); } 50% { opacity: 0.25; transform: scale(0.75); } }
    @keyframes auroraWave { 0%, 100% { transform: translateX(-12px) translateY(0px); opacity: 0.72; } 50% { transform: translateX(16px) translateY(6px); opacity: 1; } }
    @keyframes cloudA { 0%, 100% { transform: translateX(0px); } 50% { transform: translateX(22px); } }
    @keyframes cloudB { 0%, 100% { transform: translateX(0px); } 50% { transform: translateX(-18px); } }
    @keyframes cloudC { 0%, 100% { transform: translateX(0px); } 50% { transform: translateX(30px); } }
    @keyframes moonBreathe { 0%, 100% { opacity: 0.92; } 50% { opacity: 0.45; } }
    @keyframes moonDust { 0%, 100% { transform: translateY(0px); opacity: 0.9; } 50% { transform: translateY(-6px); opacity: 0.25; } }
    @keyframes shootA {
      0%, 72% { transform: translate(0px, 0px); opacity: 0; }
      75% { opacity: 1; }
      90% { transform: translate(-185px, 84px); opacity: 0; }
      100% { transform: translate(-185px, 84px); opacity: 0; }
    }
    @keyframes shootB {
      0%, 58% { transform: translate(0px, 0px); opacity: 0; }
      61% { opacity: 0.95; }
      76% { transform: translate(-155px, 68px); opacity: 0; }
      100% { transform: translate(-155px, 68px); opacity: 0; }
    }
    @keyframes shootC {
      0%, 82% { transform: translate(0px, 0px); opacity: 0; }
      85% { opacity: 0.85; }
      97% { transform: translate(-130px, 56px); opacity: 0; }
      100% { transform: translate(-130px, 56px); opacity: 0; }
    }
    @keyframes droneGlide {
      0% { transform: translate(-60px, 0px); opacity: 0; }
      8% { opacity: 0.88; }
      50% { transform: translate(430px, -6px); opacity: 0.88; }
      92% { opacity: 0.88; }
      100% { transform: translate(920px, 2px); opacity: 0; }
    }
    @keyframes winBlink { 0%, 40%, 100% { opacity: 1; } 46%, 72% { opacity: 0.14; } }
    @keyframes beaconPulse { 0%, 60%, 100% { opacity: 1; } 70%, 92% { opacity: 0.15; } }
    @keyframes carRight {
      0% { transform: translateX(-40px); opacity: 0; }
      6% { opacity: 1; }
      94% { opacity: 1; }
      100% { transform: translateX(870px); opacity: 0; }
    }
    @keyframes carLeft {
      0% { transform: translateX(870px); opacity: 0; }
      6% { opacity: 0.95; }
      94% { opacity: 0.95; }
      100% { transform: translateX(-40px); opacity: 0; }
    }
    @keyframes floatEmber {
      0% { transform: translate(0px, 0px); opacity: 0; }
      18% { opacity: 0.9; }
      60% { transform: translate(8px, -36px); opacity: 0.65; }
      100% { transform: translate(-5px, -74px); opacity: 0; }
    }
    @keyframes cursorBlink { 0%, 49% { opacity: 1; } 50%, 100% { opacity: 0; } }
    @keyframes frameScan {
      0% { transform: translateX(-220px); opacity: 0; }
      15% { opacity: 0.9; }
      85% { opacity: 0.9; }
      100% { transform: translateX(860px); opacity: 0; }
    }
    @keyframes nameGlow { 0%, 100% { opacity: 1; } 50% { opacity: 0.78; } }
    @keyframes piLed { 0%, 30%, 60%, 100% { opacity: 1; } 45%, 75% { opacity: 0.2; } }

    .aurora { animation: auroraWave 10s ease-in-out infinite; }
    .s1 { animation: twinkle 2.4s ease-in-out infinite 0s; }
    .s2 { animation: twinkle 3.1s ease-in-out infinite 0.7s; }
    .s3 { animation: twinkle 3.8s ease-in-out infinite 1.4s; }
    .s4 { animation: twinkle 2.9s ease-in-out infinite 2.1s; }
    .s5 { animation: twinkle 4.3s ease-in-out infinite 0.4s; }
    .cl1 { animation: cloudA 9.5s ease-in-out infinite; }
    .cl2 { animation: cloudB 11.5s ease-in-out infinite; }
    .cl3 { animation: cloudC 14s ease-in-out infinite 1.5s; }
    .cl4 { animation: cloudB 16s ease-in-out infinite 3s; }
    .mhalo { animation: moonBreathe 4.8s ease-in-out infinite; }
    .md1 { animation: moonDust 3.4s ease-in-out infinite 0s; }
    .md2 { animation: moonDust 4.2s ease-in-out infinite 1.2s; }
    .sh1 { animation: shootA 6.8s linear infinite 0s; }
    .sh2 { animation: shootB 9.4s linear infinite 2.5s; }
    .sh3 { animation: shootC 12.2s linear infinite 5s; }
    .drone { animation: droneGlide 16s linear infinite 1s; }
    .w1 { animation: winBlink 4.2s steps(2) infinite 0s; }
    .w2 { animation: winBlink 5.4s steps(2) infinite 1.3s; }
    .w3 { animation: winBlink 4.9s steps(2) infinite 2.5s; }
    .w4 { animation: winBlink 6.2s steps(2) infinite 0.8s; }
    .w5 { animation: winBlink 5.1s steps(2) infinite 3.4s; }
    .b1 { animation: beaconPulse 2.2s steps(2) infinite 0s; }
    .b2 { animation: beaconPulse 2.8s steps(2) infinite 0.9s; }
    .b3 { animation: beaconPulse 2.5s steps(2) infinite 1.6s; }
    .carR1 { animation: carRight 6.2s linear infinite 0s; }
    .carR2 { animation: carRight 8.4s linear infinite 3.1s; }
    .carL1 { animation: carLeft 7.3s linear infinite 1.2s; }
    .carL2 { animation: carLeft 9.6s linear infinite 4.8s; }
    .ff1 { animation: floatEmber 5.4s ease-out infinite 0s; }
    .ff2 { animation: floatEmber 6.6s ease-out infinite 1.6s; }
    .ff3 { animation: floatEmber 5.9s ease-out infinite 3.1s; }
    .ff4 { animation: floatEmber 7.2s ease-out infinite 4.3s; }
    .cur { animation: cursorBlink 1s steps(2) infinite; }
    .scanT { animation: frameScan 6.5s linear infinite 0s; }
    .scanB { animation: frameScan 6.5s linear infinite 3.25s; }
    .nglow { animation: nameGlow 3.6s ease-in-out infinite; }
    .piled { animation: piLed 1.8s steps(2) infinite; }
  </style>

  <!-- Outer Card Backplate -->
  <rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="16" fill="${skyTop}" stroke="${frameOuter}" stroke-width="1.2"/>

  <!-- Clipped Living Pixel Night-City World -->
  <g clip-path="url(#heroClip-${theme})">
    <rect x="8" y="8" width="${w - 16}" height="${h - 16}" fill="url(#sky-${theme})"/>

    <!-- 1. Animated Pixel Aurora Borealis -->
    ${buildPixelAurora(w, isDark)}

    <!-- 2. Twinkling Starfield & Pixel Cross-Sparkles -->
    <g shape-rendering="crispEdges">
      ${stars
        .map(
          (st) =>
            `<rect class="${st.c}" x="${st.x}" y="${st.y}" width="${st.s}" height="${st.s}" fill="#BAE6FD"/>`
        )
        .join('\n      ')}
      <g class="s1" fill="#E0F2FE">
        <rect x="184" y="92" width="2" height="8"/><rect x="181" y="95" width="8" height="2"/>
      </g>
      <g class="s3" fill="#7DD3FC">
        <rect x="652" y="88" width="2" height="8"/><rect x="649" y="91" width="8" height="2"/>
      </g>
      <g class="s2" fill="#BAE6FD">
        <rect x="92" y="106" width="2" height="6"/><rect x="90" y="108" width="6" height="2"/>
      </g>
      <g class="s4" fill="#E0F2FE">
        <rect x="758" y="122" width="2" height="6"/><rect x="756" y="124" width="6" height="2"/>
      </g>
    </g>

    <!-- 3. Three Staggered Animated Pixel Shooting Stars -->
    <g class="sh1" shape-rendering="crispEdges">
      <rect x="620" y="20" width="8" height="3" fill="#FFFFFF"/>
      <rect x="628" y="17" width="12" height="2" fill="#BAE6FD" opacity="0.8"/>
      <rect x="640" y="14" width="16" height="2" fill="#38BDF8" opacity="0.45"/>
    </g>
    <g class="sh2" shape-rendering="crispEdges">
      <rect x="330" y="18" width="6" height="3" fill="#E0F2FE"/>
      <rect x="336" y="15" width="10" height="2" fill="#7DD3FC" opacity="0.7"/>
      <rect x="346" y="12" width="12" height="2" fill="#38BDF8" opacity="0.35"/>
    </g>
    <g class="sh3" shape-rendering="crispEdges">
      <rect x="790" y="96" width="6" height="2" fill="#E0F2FE"/>
      <rect x="796" y="93" width="10" height="2" fill="#38BDF8" opacity="0.6"/>
    </g>

    <!-- 4. Quietly Gliding Pixel Drone -->
    <g class="drone" shape-rendering="crispEdges">
      ${renderPixelMatrix(PIXEL_DRONE, 0, 122, 2, dronePalette)}
      <rect class="b1" x="-6" y="124" width="4" height="2" fill="#7DD3FC"/>
    </g>

    <!-- 5. Breathing Pixel Crescent Moon + Floating Moondust -->
    <circle cx="722" cy="64" r="68" fill="url(#moonHalo-${theme})" class="mhalo"/>
    <g shape-rendering="crispEdges">
      ${renderPixelMatrix(MOON_BITMAP, 686, 26, 4, moonPalette)}
      <rect class="md1" x="674" y="42" width="3" height="3" fill="#BAE6FD"/>
      <rect class="md2" x="762" y="36" width="3" height="3" fill="#E0F2FE"/>
      <rect class="md1" x="768" y="72" width="2" height="2" fill="#7DD3FC"/>
      <rect class="md2" x="680" y="88" width="2" height="2" fill="#BAE6FD"/>
    </g>

    <!-- 6. Multi-Layer Parallax Drifting Pixel Clouds -->
    <g class="cl1" shape-rendering="crispEdges" opacity="0.9">
      ${renderPixelMatrix(CLOUD_LARGE, 20, 114, 4, cloudPalette)}
    </g>
    <g class="cl2" shape-rendering="crispEdges" opacity="0.92">
      ${renderPixelMatrix(CLOUD_LARGE, 692, 78, 4, cloudPalette)}
    </g>
    <g class="cl3" shape-rendering="crispEdges" opacity="0.82">
      ${renderPixelMatrix(CLOUD_SMALL, 598, 26, 3, cloudPalette)}
    </g>
    <g class="cl4" shape-rendering="crispEdges" opacity="0.55">
      ${renderPixelMatrix(CLOUD_MEDIUM, 146, 52, 3, cloudPalette)}
    </g>

    <!-- 7. Rising Pixel Fireflies / Data Embers -->
    <g shape-rendering="crispEdges">
      ${fireflies
        .map(
          (f) => `<rect class="${f.c}" x="${f.x}" y="${f.y}" width="3" height="3" fill="#7DD3FC"/>`
        )
        .join('\n      ')}
    </g>

    <!-- 8. Stepped Pixel Mountains & Living Blinking Pixel City Skyline -->
    ${buildPixelMountains(w, h - 8, isDark)}
    ${buildPixelCity(h - 8, isDark)}

    <!-- 9. Animated Pixel Highway Traffic Streaks Along Bottom Street -->
    <g shape-rendering="crispEdges">
      <g class="carR1">
        <rect x="0" y="${h - 12}" width="10" height="2" fill="#38BDF8" opacity="0.5"/>
        <rect x="10" y="${h - 12}" width="6" height="2" fill="#E0F2FE"/>
      </g>
      <g class="carR2">
        <rect x="0" y="${h - 12}" width="8" height="2" fill="#0284C7" opacity="0.55"/>
        <rect x="8" y="${h - 12}" width="5" height="2" fill="#7DD3FC"/>
      </g>
      <g class="carL1">
        <rect x="0" y="${h - 10}" width="6" height="2" fill="#BAE6FD"/>
        <rect x="6" y="${h - 10}" width="10" height="2" fill="#2563EB" opacity="0.6"/>
      </g>
      <g class="carL2">
        <rect x="0" y="${h - 10}" width="5" height="2" fill="#38BDF8"/>
        <rect x="5" y="${h - 10}" width="8" height="2" fill="#1D4ED8" opacity="0.5"/>
      </g>
    </g>
  </g>

  <!-- Ornate Double Pixel Frame + Animated Scanning Edge Glints -->
  <rect x="8" y="8" width="${w - 16}" height="${h - 16}" rx="12" fill="none" stroke="${frameStroke}" stroke-opacity="0.78" stroke-width="1.5"/>
  <rect x="12" y="12" width="${w - 24}" height="${h - 24}" rx="9" fill="none" stroke="${frameStroke}" stroke-opacity="0.22" stroke-width="1"/>
  <g clip-path="url(#heroClip-${theme})">
    <rect class="scanT" x="0" y="8" width="180" height="2" fill="url(#glint-${theme})"/>
    <rect class="scanB" x="0" y="${h - 10}" width="180" height="2" fill="url(#glint-${theme})"/>
  </g>
  <g shape-rendering="crispEdges" fill="#7DD3FC">
    <rect x="11" y="11" width="6" height="2"/><rect x="11" y="11" width="2" height="6"/>
    <rect x="${w - 17}" y="11" width="6" height="2"/><rect x="${w - 13}" y="11" width="2" height="6"/>
    <rect x="11" y="${h - 13}" width="6" height="2"/><rect x="11" y="${h - 17}" width="2" height="6"/>
    <rect x="${w - 17}" y="${h - 13}" width="6" height="2"/><rect x="${w - 13}" y="${h - 17}" width="2" height="6"/>
  </g>

  <!-- CENTER IDENTITY CONTENT: DESKTOP (> 520px, unchanged) -->
  <g class="desktop-ui">
    <text x="224" y="54" class="cmd">&gt; hello_world();<tspan class="cur">_</tspan></text>

    <rect x="212" y="64" width="3.5" height="32" rx="1.5" fill="#38BDF8" class="nglow" filter="url(#blueGlow-${theme})"/>
    <text x="228" y="91" class="nameWhite">RAZIEF AFKAR <tspan class="nameBlue nglow" filter="url(#blueGlow-${theme})">RUSLI</tspan></text>

    <line x1="184" y1="112" x2="232" y2="112" stroke="url(#accentLine-${theme})" stroke-width="1.2"/>
    <text x="${w / 2}" y="116" text-anchor="middle" class="sub">FULL-STACK DEVELOPER · IOT ENTHUSIAST</text>
    <line x1="608" y1="112" x2="656" y2="112" stroke="url(#accentLine-${theme})" stroke-width="1.2"/>

    <!-- Focus Pill Bar (4 Crisp Pixel Icons + Blinking Raspberry Pi Activity LED!) -->
    <g transform="translate(124, 134)">
      <rect x="0" y="0" width="592" height="34" rx="10" fill="${pillBg}" fill-opacity="0.88" stroke="#38BDF8" stroke-opacity="0.54" stroke-width="1.2"/>

      <!-- Web & Backend -->
      <g transform="translate(16, 10)" shape-rendering="crispEdges" fill="#38BDF8">
        <rect x="0" y="5" width="2" height="4"/><rect x="2" y="3" width="2" height="2"/><rect x="2" y="9" width="2" height="2"/>
        <rect x="10" y="5" width="2" height="4"/><rect x="8" y="3" width="2" height="2"/><rect x="8" y="9" width="2" height="2"/>
        <rect x="5" y="2" width="2" height="10"/>
      </g>
      <text x="36" y="21" class="barTxt">Web &amp; Backend</text>
      <line x1="142" y1="8" x2="142" y2="26" stroke="#38BDF8" stroke-opacity="0.32" stroke-width="1"/>

      <!-- Mobile Flutter -->
      <g transform="translate(156, 9)" shape-rendering="crispEdges" fill="#38BDF8">
        <rect x="2" y="0" width="8" height="14"/><rect x="4" y="2" width="4" height="8" fill="${pillBg}"/><rect x="5" y="11" width="2" height="2" fill="#E0F2FE"/>
      </g>
      <text x="176" y="21" class="barTxt">Mobile Flutter</text>
      <line x1="278" y1="8" x2="278" y2="26" stroke="#38BDF8" stroke-opacity="0.32" stroke-width="1"/>

      <!-- IoT · Raspberry Pi (with blinking activity LED!) -->
      <g transform="translate(292, 9)" shape-rendering="crispEdges" fill="#38BDF8">
        <rect x="2" y="2" width="10" height="10"/><rect x="4" y="4" width="6" height="6" fill="${pillBg}"/>
        <rect class="piled" x="6" y="6" width="2" height="2" fill="#34D399"/>
        <rect x="4" y="0" width="2" height="2"/><rect x="8" y="0" width="2" height="2"/>
        <rect x="4" y="12" width="2" height="2"/><rect x="8" y="12" width="2" height="2"/>
        <rect x="0" y="4" width="2" height="2"/><rect x="0" y="8" width="2" height="2"/>
        <rect x="12" y="4" width="2" height="2"/><rect x="12" y="8" width="2" height="2"/>
      </g>
      <text x="314" y="21" class="barTxt">IoT · Raspberry Pi</text>
      <line x1="440" y1="8" x2="440" y2="26" stroke="#38BDF8" stroke-opacity="0.32" stroke-width="1"/>

      <!-- Web Security -->
      <g transform="translate(456, 9)" shape-rendering="crispEdges" fill="#38BDF8">
        <rect x="2" y="1" width="8" height="2"/><rect x="1" y="3" width="10" height="6"/><rect x="2" y="9" width="8" height="2"/><rect x="4" y="11" width="4" height="2"/>
        <rect x="5" y="5" width="2" height="4" fill="${pillBg}"/>
      </g>
      <text x="476" y="21" class="barTxt">Web Security</text>
    </g>

    <!-- 5 Compact Language Pills Inside Banner -->
    ${techPills
      .map((lang, idx) => {
        const px = pillsStartX + idx * (pillW + pillGap)
        return `<g transform="translate(${px.toFixed(1)}, 182)">
      <rect x="0" y="0" width="${pillW}" height="24" rx="6" fill="${pillBg}" fill-opacity="0.9" stroke="#60A5FA" stroke-opacity="0.62" stroke-width="1.1"/>
      <text x="${pillW / 2}" y="15.5" text-anchor="middle" class="chipTxt">${esc(lang)}</text>
    </g>`
      })
      .join('\n    ')}
  </g>

  <!-- CENTER IDENTITY CONTENT: MOBILE (<= 520px, large high-legibility typography) -->
  <g class="mobile-ui">
    <text x="${w / 2}" y="54" text-anchor="middle" class="mCmd">&gt; hello_world();<tspan class="cur">_</tspan></text>
    <text x="${w / 2}" y="110" text-anchor="middle" class="mNameW">RAZIEF AFKAR <tspan class="mNameB nglow" filter="url(#blueGlow-${theme})">RUSLI</tspan></text>
    <text x="${w / 2}" y="146" text-anchor="middle" class="mSub">FULL-STACK · MOBILE · IOT</text>

    <g transform="translate(66, 170)">
      <rect x="0" y="0" width="222" height="40" rx="10" fill="${pillBg}" fill-opacity="0.92" stroke="#38BDF8" stroke-opacity="0.72" stroke-width="1.6"/>
      <text x="111" y="26" text-anchor="middle" class="mChip">Web &amp; Flutter</text>

      <rect x="240" y="0" width="240" height="40" rx="10" fill="${pillBg}" fill-opacity="0.92" stroke="#38BDF8" stroke-opacity="0.72" stroke-width="1.6"/>
      <circle cx="262" cy="20" r="4.5" fill="#34D399" class="piled"/>
      <text x="368" y="26" text-anchor="middle" class="mChip">Raspberry Pi IoT</text>

      <rect x="498" y="0" width="210" height="40" rx="10" fill="${pillBg}" fill-opacity="0.92" stroke="#38BDF8" stroke-opacity="0.72" stroke-width="1.6"/>
      <text x="603" y="26" text-anchor="middle" class="mChip">Web Security</text>
    </g>
  </g>
</svg>`

  writeFileSync(resolve(OUT, `header-${theme}.svg`), svg, 'utf8')
}

// =========================================================================
// 2. SOLID BRAND CONNECT & CAPABILITY BUTTONS (Exact Image 2 Style!)
//    Zero "Chat / Visit / Connect / Profile" clutter — just Icon + Name!
// =========================================================================
function buildSolidBadge({ file, label, bg, iconSvg, textColor = '#FFFFFF', iconMode = 'stroke' }) {
  const textW = Math.round(label.length * 7.6)
  const w = Math.max(92, 34 + textW + 16)
  const h = 30

  const iconWrap =
    iconMode === 'fill'
      ? `<g transform="translate(11, 7.5) scale(0.625)" fill="${textColor}">${iconSvg}</g>`
      : `<g transform="translate(11, 7.5) scale(0.625)" fill="none" stroke="${textColor}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${iconSvg}</g>`

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}">
  <rect width="${w}" height="${h}" rx="4" fill="${bg}"/>
  ${iconWrap}
  <text x="${(32 + (w - 32) / 2 - 2).toFixed(1)}" y="19" text-anchor="middle" font-family="${FONT_SANS}" font-size="10.5" font-weight="700" letter-spacing="1" fill="${textColor}">${esc(label)}</text>
</svg>`

  writeFileSync(resolve(BADGES_OUT, file), svg, 'utf8')
}

buildPixelHero('dark')
buildPixelHero('light')

// Solid brand Connect buttons (Image 2 style: icon + platform name only!)
buildSolidBadge({
  file: 'connect-portfolio.svg',
  label: 'PORTFOLIO',
  bg: '#0284C7',
  iconSvg: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a13 13 0 0 1 0 18M12 3a13 13 0 0 0 0 18"/>',
})
buildSolidBadge({
  file: 'connect-jobstreet.svg',
  label: 'JOBSTREET',
  bg: '#1C3FAA',
  iconSvg: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M3 12h18"/>',
})
buildSolidBadge({
  file: 'connect-instagram.svg',
  label: 'INSTAGRAM',
  bg: '#E4405F',
  iconSvg: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1.2" fill="#FFFFFF" stroke="none"/>',
})
buildSolidBadge({
  file: 'connect-whatsapp.svg',
  label: 'WHATSAPP',
  bg: '#16A34A',
  iconSvg: '<path d="M21 11.5a8.5 8.5 0 0 1-12.7 7.4L3 20.5l1.6-4.7A8.5 8.5 0 1 1 21 11.5Z"/><path d="M9.5 9.5c.3 1.5 1.8 3.2 3.5 3.8l1.2-.8 1.5.7-.3 1.3c-2.6.5-6.6-2.8-6.9-5.8l1.2-.5.8 1.3z"/>',
})
buildSolidBadge({
  file: 'connect-gmail.svg',
  label: 'GMAIL',
  bg: '#EA4335',
  iconSvg: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
})

// Solid colorful capability pills beneath Tech Stack icons (matching Image 2 bottom rows!)
buildSolidBadge({
  file: 'cap-rpi-iot.svg',
  label: 'RASPBERRY PI IOT',
  bg: '#C51A4A',
  iconSvg: '<rect x="5" y="5" width="14" height="14" rx="2"/><path d="M9 1v4M15 1v4M9 19v4M15 19v4M1 9h4M1 15h4M19 9h4M19 15h4"/>',
})
buildSolidBadge({
  file: 'cap-rpi-os.svg',
  label: 'RASPBERRY PI OS',
  bg: '#A81D33',
  iconSvg: '<circle cx="12" cy="12" r="9"/><path d="M12 7a5 5 0 1 1-4.3 7.5"/>',
})
buildSolidBadge({
  file: 'cap-csp.svg',
  label: 'STRICT CSP & SRI',
  bg: '#0284C7',
  iconSvg: '<path d="M12 2l8 4v6c0 5-3.4 9.2-8 10-4.6-.8-8-5-8-10V6l8-4z"/><path d="M9 12l2 2 4-4"/>',
})
buildSolidBadge({
  file: 'cap-waf.svg',
  label: 'CLOUDFLARE WAF',
  bg: '#D97706',
  iconSvg: '<path d="M18 10h-1.3A6 6 0 1 0 6 16h12a4 4 0 0 0 0-8z"/>',
})
buildSolidBadge({
  file: 'cap-owasp.svg',
  label: 'OWASP TOP 10',
  bg: '#1E293B',
  iconSvg: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
})
buildSolidBadge({
  file: 'cap-selfhost.svg',
  label: 'SELF-HOSTED LINUX',
  bg: '#15803D',
  iconSvg: '<rect x="3" y="4" width="18" height="6" rx="1.5"/><rect x="3" y="14" width="18" height="6" rx="1.5"/><circle cx="7" cy="7" r="1" fill="#FFFFFF" stroke="none"/><circle cx="7" cy="17" r="1" fill="#FFFFFF" stroke="none"/>',
})

console.log('Generated super-animated blue pixel hero SVGs and solid brand/capability badges')
