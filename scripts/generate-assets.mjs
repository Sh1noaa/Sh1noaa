import { writeFileSync, mkdirSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const OUT = resolve(__dirname, '..', 'assets')
mkdirSync(OUT, { recursive: true })

const FONT_SANS = "'Segoe UI', -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif"

function buildHeader(theme) {
  const isDark = theme === 'dark'
  const w = 840
  const h = 196

  const bgStart = isDark ? '#0F172A' : '#0F2942'
  const bgMid = isDark ? '#16283B' : '#164E63'
  const bgEnd = isDark ? '#113A4A' : '#0E7490'
  const border = isDark ? '#30363D' : '#CBD5E1'
  const glassFill = isDark ? '#FFFFFF' : '#FFFFFF'
  const glassOp1 = isDark ? '0.045' : '0.09'
  const glassOp2 = isDark ? '0.03' : '0.06'
  const lineColor = isDark ? '#38BDF8' : '#7DD3FC'

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Razief Afkar Rusli - Software Developer and IoT Enthusiast">
  <defs>
    <linearGradient id="bg-${theme}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${bgStart}"/>
      <stop offset="52%" stop-color="${bgMid}"/>
      <stop offset="100%" stop-color="${bgEnd}"/>
    </linearGradient>
    <radialGradient id="orb-${theme}" cx="82%" cy="22%" r="55%">
      <stop offset="0%" stop-color="#38BDF8" stop-opacity="${isDark ? '0.22' : '0.28'}"/>
      <stop offset="100%" stop-color="#38BDF8" stop-opacity="0"/>
    </radialGradient>
    <clipPath id="clip-${theme}">
      <rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="14"/>
    </clipPath>
  </defs>
  <style>
    .name { font-family: ${FONT_SANS}; font-size: 36px; font-weight: 700; fill: #F8FAFC; letter-spacing: -0.4px; }
    .role { font-family: ${FONT_SANS}; font-size: 15.5px; font-weight: 500; fill: #CBD5E1; letter-spacing: 0.2px; }
    .tag { font-family: ${FONT_SANS}; font-size: 13px; font-weight: 500; fill: #94A3B8; }
  </style>

  <g clip-path="url(#clip-${theme})">
    <rect x="0" y="0" width="${w}" height="${h}" fill="url(#bg-${theme})"/>
    <rect x="0" y="0" width="${w}" height="${h}" fill="url(#orb-${theme})"/>

    <!-- Subtle architectural translucent panels inspired by clean glass banner -->
    <rect x="520" y="-20" width="180" height="240" rx="18" fill="${glassFill}" opacity="${glassOp1}" transform="rotate(-12 610 100)"/>
    <rect x="650" y="34" width="160" height="190" rx="16" fill="${glassFill}" opacity="${glassOp2}" transform="rotate(-12 730 129)"/>
    <circle cx="748" cy="54" r="56" fill="none" stroke="#38BDF8" stroke-opacity="0.16" stroke-width="1.2"/>
    <circle cx="748" cy="54" r="28" fill="none" stroke="#38BDF8" stroke-opacity="0.12" stroke-width="1.2"/>
  </g>

  <rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="14" fill="none" stroke="${border}" stroke-width="1.2"/>

  <text x="44" y="84" class="name">Razief Afkar Rusli</text>
  <rect x="44" y="102" width="56" height="3" rx="1.5" fill="${lineColor}"/>
  <text x="44" y="132" class="role">Software Developer  ·  Web &amp; Mobile  ·  IoT Enthusiast (Raspberry Pi)</text>
  <text x="44" y="158" class="tag">TypeScript · React · Flutter · Laravel · Python · Raspberry Pi</text>
</svg>`

  writeFileSync(resolve(OUT, `header-${theme}.svg`), svg, 'utf8')
}

buildHeader('dark')
buildHeader('light')
console.log('Generated header-dark.svg and header-light.svg')
