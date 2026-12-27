import { writeFileSync, mkdirSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const OUT = resolve(__dirname, '..', 'assets')
mkdirSync(OUT, { recursive: true })

const TOKEN = process.env.GITHUB_TOKEN
const LOGIN = process.env.GITHUB_LOGIN || 'Sh1noaa'

const FONT_SANS = "'Segoe UI', -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif"

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function fmtDate(iso) {
  if (!iso) return ''
  const [y, m, d] = iso.split('-').map(Number)
  return `${MONTHS[m - 1]} ${d}, ${y}`
}

function fmtShort(iso) {
  if (!iso) return ''
  const [, m, d] = iso.split('-').map(Number)
  return `${MONTHS[m - 1]} ${d}`
}

async function graphql(query, variables) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      'Content-Type': 'application/json',
      'User-Agent': 'Sh1noaa-Profile-Stats',
    },
    body: JSON.stringify({ query, variables }),
  })
  if (!res.ok) throw new Error(`GitHub GraphQL HTTP ${res.status}: ${await res.text()}`)
  const json = await res.json()
  if (json.errors) throw new Error(`GitHub GraphQL error: ${JSON.stringify(json.errors)}`)
  return json.data
}

async function fetchFullContributionHistory() {
  if (!TOKEN) throw new Error('GITHUB_TOKEN is required')

  const meta = await graphql(
    `query($login: String!) {
      user(login: $login) {
        createdAt
        contributionsCollection {
          contributionYears
        }
      }
    }`,
    { login: LOGIN }
  )

  const years = [...meta.user.contributionsCollection.contributionYears].sort((a, b) => a - b)
  const dayMap = new Map()

  for (const year of years) {
    const from = `${year}-01-01T00:00:00Z`
    const to = `${year}-12-31T23:59:59Z`
    const data = await graphql(
      `query($login: String!, $from: DateTime!, $to: DateTime!) {
        user(login: $login) {
          contributionsCollection(from: $from, to: $to) {
            contributionCalendar {
              weeks {
                contributionDays {
                  date
                  contributionCount
                }
              }
            }
          }
        }
      }`,
      { login: LOGIN, from, to }
    )

    for (const week of data.user.contributionsCollection.contributionCalendar.weeks) {
      for (const day of week.contributionDays) {
        dayMap.set(day.date, day.contributionCount)
      }
    }
  }

  const todayIso = new Date().toISOString().slice(0, 10)
  const allDays = [...dayMap.entries()]
    .filter(([date]) => date <= todayIso)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, count]) => ({ date, count }))

  const totalContributions = allDays.reduce((sum, d) => sum + d.count, 0)
  const firstActive = allDays.find((d) => d.count > 0)?.date || allDays[0]?.date || todayIso

  // Compute longest streak
  let longest = 0
  let longestStart = null
  let longestEnd = null
  let run = 0
  let runStart = null

  for (const d of allDays) {
    if (d.count > 0) {
      if (run === 0) runStart = d.date
      run += 1
      if (run > longest) {
        longest = run
        longestStart = runStart
        longestEnd = d.date
      }
    } else {
      run = 0
      runStart = null
    }
  }

  // Compute current streak (includes today, or ending yesterday if today has 0 so far)
  let current = 0
  let currentStart = null
  let currentEnd = null
  let idx = allDays.length - 1
  if (idx >= 0 && allDays[idx].count === 0) idx -= 1
  while (idx >= 0 && allDays[idx].count > 0) {
    if (current === 0) currentEnd = allDays[idx].date
    currentStart = allDays[idx].date
    current += 1
    idx -= 1
  }

  // Last 30 days for activity line graph
  const last30 = allDays.slice(-30)

  return {
    totalContributions,
    firstActive,
    currentStreak: current,
    currentStart,
    currentEnd,
    longestStreak: longest,
    longestStart,
    longestEnd,
    last30,
  }
}

function renderStreakSvg(stats, theme) {
  const isDark = theme === 'dark'
  const w = 780
  const h = 190
  const bg = isDark ? '#0D1117' : '#FFFFFF'
  const border = isDark ? '#30363D' : '#D0D7DE'
  const divider = isDark ? '#21262D' : '#E5E7EB'
  const numColor = isDark ? '#F0F6FC' : '#1F2328'
  const accent = isDark ? '#38BDF8' : '#0284C7'
  const labelColor = isDark ? '#C9D1D9' : '#24292F'
  const subColor = isDark ? '#8B949E' : '#57606A'
  const ringBg = isDark ? '#21262D' : '#E5E7EB'

  const currentRange =
    stats.currentStreak > 0
      ? stats.currentStart === stats.currentEnd
        ? fmtShort(stats.currentEnd)
        : `${fmtShort(stats.currentStart)} - ${fmtShort(stats.currentEnd)}`
      : 'No active streak'

  const longestRange =
    stats.longestStreak > 0
      ? stats.longestStart === stats.longestEnd
        ? fmtShort(stats.longestEnd)
        : `${fmtShort(stats.longestStart)} - ${fmtShort(stats.longestEnd)}`
      : '-'

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="GitHub Contribution Streak for ${esc(LOGIN)}">
  <style>
    .big { font-family: ${FONT_SANS}; font-size: 34px; font-weight: 700; fill: ${numColor}; }
    .ringNum { font-family: ${FONT_SANS}; font-size: 32px; font-weight: 700; fill: ${numColor}; }
    .lbl { font-family: ${FONT_SANS}; font-size: 14px; font-weight: 600; fill: ${labelColor}; }
    .lblAccent { font-family: ${FONT_SANS}; font-size: 14px; font-weight: 700; fill: ${accent}; }
    .sub { font-family: ${FONT_SANS}; font-size: 12px; font-weight: 400; fill: ${subColor}; }
    @media (max-width: 520px) {
      .big { font-size: 46px; }
      .ringNum { font-size: 40px; }
      .lbl, .lblAccent { font-size: 19px; }
      .sub { font-size: 16px; }
    }
  </style>

  <rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="12" fill="${bg}" stroke="${border}" stroke-width="1.4"/>

  <!-- Column Dividers -->
  <line x1="260" y1="24" x2="260" y2="${h - 24}" stroke="${divider}" stroke-width="1.4"/>
  <line x1="520" y1="24" x2="520" y2="${h - 24}" stroke="${divider}" stroke-width="1.4"/>

  <!-- Col 1: Total Contributions -->
  <text x="130" y="84" text-anchor="middle" class="big">${stats.totalContributions.toLocaleString('en-US')}</text>
  <text x="130" y="122" text-anchor="middle" class="lbl">Total Contributions</text>
  <text x="130" y="150" text-anchor="middle" class="sub">${esc(fmtDate(stats.firstActive))} - Present</text>

  <!-- Col 2: Current Streak Ring -->
  <circle cx="390" cy="68" r="40" fill="none" stroke="${ringBg}" stroke-width="5"/>
  <circle cx="390" cy="68" r="40" fill="none" stroke="${accent}" stroke-width="5" stroke-dasharray="208 44" stroke-linecap="round" transform="rotate(-70 390 68)"/>
  <text x="390" y="81" text-anchor="middle" class="ringNum">${stats.currentStreak}</text>
  <text x="390" y="134" text-anchor="middle" class="lblAccent">Current Streak</text>
  <text x="390" y="160" text-anchor="middle" class="sub">${esc(currentRange)}</text>

  <!-- Col 3: Longest Streak -->
  <text x="650" y="84" text-anchor="middle" class="big">${stats.longestStreak}</text>
  <text x="650" y="122" text-anchor="middle" class="lbl">Longest Streak</text>
  <text x="650" y="150" text-anchor="middle" class="sub">${esc(longestRange)}</text>
</svg>`
}

function buildSmoothPath(points) {
  if (points.length === 0) return ''
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)]
    const p1 = points[i]
    const p2 = points[i + 1]
    const p3 = points[Math.min(points.length - 1, i + 2)]
    const cp1x = p1.x + (p2.x - p0.x) / 6
    const cp1y = Math.min(226, Math.max(54, p1.y + (p2.y - p0.y) / 6))
    const cp2x = p2.x - (p3.x - p1.x) / 6
    const cp2y = Math.min(226, Math.max(54, p2.y - (p3.y - p1.y) / 6))
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`
  }
  return d
}

function renderActivityGraphSvg(stats, theme) {
  const isDark = theme === 'dark'
  const w = 780
  const h = 278
  const bg = isDark ? '#0D1117' : '#FFFFFF'
  const border = isDark ? '#30363D' : '#D0D7DE'
  const grid = isDark ? '#21262D' : '#EAEEF2'
  const titleColor = isDark ? '#C9D1D9' : '#24292F'
  const axisColor = isDark ? '#8B949E' : '#57606A'
  const lineColor = isDark ? '#38BDF8' : '#0284C7'
  const dotFill = isDark ? '#F0F6FC' : '#FFFFFF'

  const days = stats.last30
  const maxVal = Math.max(5, ...days.map((d) => d.count))
  const yCeiling = Math.ceil(maxVal / 5) * 5

  const padL = 54
  const padR = 26
  const padT = 56
  const padB = 52
  const chartW = w - padL - padR
  const chartH = h - padT - padB

  const points = days.map((d, i) => {
    const x = padL + (i / Math.max(1, days.length - 1)) * chartW
    const y = padT + chartH - (d.count / yCeiling) * chartH
    return { x, y, date: d.date, count: d.count }
  })

  const pathD = buildSmoothPath(points)
  const areaD = `${pathD} L ${points[points.length - 1].x.toFixed(1)} ${padT + chartH} L ${points[0].x.toFixed(1)} ${padT + chartH} Z`

  const yTicks = 4
  const yLines = Array.from({ length: yTicks + 1 }, (_, i) => {
    const val = Math.round((yCeiling / yTicks) * (yTicks - i))
    const y = padT + (chartH / yTicks) * i
    return `
    <line x1="${padL}" y1="${y.toFixed(1)}" x2="${w - padR}" y2="${y.toFixed(1)}" stroke="${grid}" stroke-width="1"/>
    <text x="${padL - 10}" y="${(y + 4).toFixed(1)}" text-anchor="end" class="ax">${val}</text>`
  }).join('')

  const xLabels = points
    .filter((_, i) => i === 0 || i === days.length - 1 || i % 5 === 0)
    .map(
      (p) =>
        `<text x="${p.x.toFixed(1)}" y="${h - 24}" text-anchor="middle" class="ax">${esc(p.date.slice(8))}</text>`
    )
    .join('\n  ')

  const dots = points
    .map(
      (p) =>
        `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${p.count > 0 ? 3.8 : 2.3}" fill="${p.count > 0 ? dotFill : lineColor}" stroke="${lineColor}" stroke-width="${p.count > 0 ? 2.2 : 0}" opacity="${p.count > 0 ? 1 : 0.45}"/>`
    )
    .join('\n  ')

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Razief Afkar Rusli Contribution Graph (Last 30 Days)">
  <defs>
    <linearGradient id="area-${theme}" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="${lineColor}" stop-opacity="${isDark ? '0.28' : '0.2'}"/>
      <stop offset="100%" stop-color="${lineColor}" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <style>
    .ttl { font-family: ${FONT_SANS}; font-size: 15px; font-weight: 600; fill: ${titleColor}; }
    .ax { font-family: ${FONT_SANS}; font-size: 11px; fill: ${axisColor}; }
    .lbl { font-family: ${FONT_SANS}; font-size: 11.5px; font-weight: 500; fill: ${axisColor}; }
    .curve { fill: none; stroke: ${lineColor}; stroke-width: 2.6; stroke-linecap: round; stroke-linejoin: round; }
    @media (max-width: 520px) {
      .ttl { font-size: 21px; }
      .ax { font-size: 16px; font-weight: 600; }
      .lbl { font-size: 16px; font-weight: 600; }
      .curve { stroke-width: 4.2; }
    }
  </style>

  <rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="12" fill="${bg}" stroke="${border}" stroke-width="1.4"/>
  <text x="${w / 2}" y="34" text-anchor="middle" class="ttl">Razief Afkar Rusli's Contribution Graph (Last 30 Days)</text>

  ${yLines}

  <path d="${areaD}" fill="url(#area-${theme})"/>
  <path d="${pathD}" class="curve"/>
  ${dots}

  ${xLabels}
  <text x="${w / 2}" y="${h - 6}" text-anchor="middle" class="lbl">Days</text>
</svg>`
}

const stats = await fetchFullContributionHistory()
writeFileSync(resolve(OUT, 'streak-dark.svg'), renderStreakSvg(stats, 'dark'), 'utf8')
writeFileSync(resolve(OUT, 'streak-light.svg'), renderStreakSvg(stats, 'light'), 'utf8')
writeFileSync(resolve(OUT, 'activity-graph-dark.svg'), renderActivityGraphSvg(stats, 'dark'), 'utf8')
writeFileSync(resolve(OUT, 'activity-graph-light.svg'), renderActivityGraphSvg(stats, 'light'), 'utf8')
console.log('Updated streak & activity-graph SVGs:', {
  totalContributions: stats.totalContributions,
  currentStreak: stats.currentStreak,
  longestStreak: stats.longestStreak,
  firstActive: stats.firstActive,
})
