import { writeFileSync, mkdirSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const OUT = resolve(__dirname, '..', 'assets')
mkdirSync(OUT, { recursive: true })

const TOKEN = process.env.GITHUB_TOKEN
const LOGIN = process.env.GITHUB_LOGIN || 'Sh1noaa'

const FONT_SANS = "'Segoe UI', -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif"
const FONT_MONO = "'JetBrains Mono', 'Cascadia Code', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

async function fetchStats() {
  if (!TOKEN) {
    throw new Error('GITHUB_TOKEN is required to generate live telemetry.svg')
  }

  const query = `
    query($login: String!) {
      user(login: $login) {
        repositories(first: 100, ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC) {
          totalCount
          nodes {
            name
            languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
              edges {
                size
                node {
                  name
                  color
                }
              }
            }
          }
        }
        contributionsCollection {
          totalCommitContributions
          contributionCalendar {
            totalContributions
          }
        }
      }
    }
  `

  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      'Content-Type': 'application/json',
      'User-Agent': 'Sh1noaa-Profile-Telemetry',
    },
    body: JSON.stringify({ query, variables: { login: LOGIN } }),
  })

  if (!res.ok) {
    throw new Error(`GitHub GraphQL HTTP ${res.status}: ${await res.text()}`)
  }

  const json = await res.json()
  if (json.errors) {
    throw new Error(`GitHub GraphQL error: ${JSON.stringify(json.errors)}`)
  }

  const user = json.data.user
  const langMap = new Map()
  for (const repo of user.repositories.nodes) {
    for (const edge of repo.languages.edges) {
      const name = edge.node.name
      if (name === 'HTML' && edge.size > 4_000_000) continue
      const prev = langMap.get(name) || { name, color: edge.node.color || '#94A3B8', size: 0 }
      prev.size += edge.size
      langMap.set(name, prev)
    }
  }

  const sorted = [...langMap.values()].sort((a, b) => b.size - a.size).slice(0, 6)
  const totalBytes = sorted.reduce((acc, item) => acc + item.size, 0) || 1
  const languages = sorted.map((item) => ({
    ...item,
    pct: Number(((item.size / totalBytes) * 100).toFixed(1)),
  }))

  return {
    publicRepos: user.repositories.totalCount,
    contributions1Y: user.contributionsCollection.contributionCalendar.totalContributions,
    commits1Y: user.contributionsCollection.totalCommitContributions,
    languages,
    syncedDate: new Date().toISOString().slice(0, 10),
  }
}

function renderTelemetrySvg(stats) {
  const w = 900
  const h = 238
  const kpis = [
    { label: 'PUBLIC REPOS', value: String(stats.publicRepos), accent: '#FBBF24' },
    { label: 'CONTRIBUTIONS (1Y)', value: String(stats.contributions1Y), accent: '#34D399' },
    { label: 'COMMITS (1Y)', value: String(stats.commits1Y), accent: '#38BDF8' },
    { label: 'TOEFL SCORE', value: '557', accent: '#A78BFA' },
  ]

  const boxW = 196
  const boxGap = 14
  const startX = (w - (boxW * 4 + boxGap * 3)) / 2

  const kpiMarkup = kpis
    .map((k, i) => {
      const bx = startX + i * (boxW + boxGap)
      return `
  <g transform="translate(${bx}, 68)">
    <rect x="0" y="0" width="${boxW}" height="74" rx="10" fill="#0D131F" stroke="#1E293B" stroke-width="1.2"/>
    <rect x="0" y="0" width="${boxW}" height="2.5" rx="1.2" fill="${k.accent}" opacity="0.85"/>
    <text x="${boxW / 2}" y="28" text-anchor="middle" class="klabel">${esc(k.label)}</text>
    <text x="${boxW / 2}" y="58" text-anchor="middle" class="kval" fill="${k.accent}">${esc(k.value)}</text>
  </g>`
    })
    .join('')

  const barX = startX
  const barW = boxW * 4 + boxGap * 3
  const barY = 172
  let curX = barX

  const segments = stats.languages
    .map((lang, idx) => {
      const isLast = idx === stats.languages.length - 1
      const segW = isLast ? Math.max(4, barX + barW - curX) : Math.max(6, (lang.pct / 100) * barW)
      const sx = curX
      curX += segW
      return `<rect x="${sx.toFixed(1)}" y="${barY}" width="${segW.toFixed(1)}" height="9" fill="${esc(lang.color)}"/>`
    })
    .join('\n    ')

  const legendStep = barW / Math.max(1, stats.languages.length)
  const legend = stats.languages
    .map((lang, idx) => {
      const lx = barX + idx * legendStep
      return `
    <g transform="translate(${lx.toFixed(1)}, 206)">
      <circle cx="5" cy="-3.5" r="3.5" fill="${esc(lang.color)}"/>
      <text x="14" y="0" class="leg">${esc(lang.name)} ${lang.pct}%</text>
    </g>`
    })
    .join('')

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Live GitHub Telemetry for ${esc(LOGIN)}">
  <defs>
    <pattern id="dotGridT" width="24" height="24" patternUnits="userSpaceOnUse">
      <circle cx="2" cy="2" r="0.9" fill="#334155" opacity="0.45"/>
    </pattern>
    <linearGradient id="topBeamT" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#F59E0B" stop-opacity="0"/>
      <stop offset="50%" stop-color="#FBBF24" stop-opacity="0.85"/>
      <stop offset="100%" stop-color="#F59E0B" stop-opacity="0"/>
    </linearGradient>
    <clipPath id="barClip">
      <rect x="${barX}" y="${barY}" width="${barW}" height="9" rx="4.5"/>
    </clipPath>
  </defs>
  <style>
    .hdr { font-family: ${FONT_MONO}; font-size: 11px; font-weight: 700; letter-spacing: 2.4px; fill: #FBBF24; }
    .sync { font-family: ${FONT_MONO}; font-size: 10px; font-weight: 500; letter-spacing: 1.5px; fill: #64748B; }
    .klabel { font-family: ${FONT_MONO}; font-size: 9.5px; font-weight: 600; letter-spacing: 1.5px; fill: #94A3B8; }
    .kval { font-family: ${FONT_SANS}; font-size: 28px; font-weight: 800; }
    .leg { font-family: ${FONT_MONO}; font-size: 10px; font-weight: 600; fill: #CBD5E1; }
  </style>

  <rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="16" fill="#090C12" stroke="#1E293B" stroke-width="1.2"/>
  <rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="15" fill="url(#dotGridT)" opacity="0.5"/>
  <line x1="200" y1="1.5" x2="700" y2="1.5" stroke="url(#topBeamT)" stroke-width="1.5"/>

  <g stroke="#F59E0B" stroke-width="2" stroke-linecap="square" fill="none" opacity="0.9">
    <path d="M 14 32 L 14 14 L 32 14"/>
    <path d="M ${w - 32} 14 L ${w - 14} 14 L ${w - 14} 32"/>
    <path d="M 14 ${h - 32} L 14 ${h - 14} L 32 ${h - 14}"/>
    <path d="M ${w - 32} ${h - 14} L ${w - 14} ${h - 14} L ${w - 14} ${h - 32}"/>
  </g>

  <text x="${startX}" y="44" class="hdr">TELEMETRY // LIVE GITHUB METRICS</text>
  <text x="${w - startX}" y="44" text-anchor="end" class="sync">AUTO-SYNCED · ${esc(stats.syncedDate)} UTC</text>

  ${kpiMarkup}

  <text x="${barX}" y="162" class="klabel">PRIMARY CODEBASE DISTRIBUTION (PUBLIC REPOS)</text>
  <g clip-path="url(#barClip)">
    <rect x="${barX}" y="${barY}" width="${barW}" height="9" fill="#1E293B"/>
    ${segments}
  </g>
  ${legend}
</svg>`
}

const stats = await fetchStats()
writeFileSync(resolve(OUT, 'telemetry.svg'), renderTelemetrySvg(stats), 'utf8')
console.log('Updated assets/telemetry.svg:', JSON.stringify(stats))
