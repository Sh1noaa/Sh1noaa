import { writeFileSync, mkdirSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { renderStatBadge } from './generate-manga-assets.mjs'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ASSETS = resolve(__dirname, '..', 'assets')
mkdirSync(resolve(ASSETS, 'stats'), { recursive: true })

const TOKEN = process.env.GITHUB_TOKEN
const LOGIN = process.env.GITHUB_LOGIN || 'Sh1noaa'

const STAT_ICONS = {
  repos: `<path d="M2 3h10a2 2 0 0 1 2 2v11l-3-2H2a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><line x1="4.5" y1="7" x2="10.5" y2="7"/><line x1="4.5" y1="10" x2="8.5" y2="10"/>`,
  contribs: `<polygon points="8.5,1 2,9.5 7.5,9.5 6.5,15.5 13,7 7.5,7" fill="#ffffff" stroke="none"/>`,
  streak: `<path d="M8.5 1C9.8 4.4 13 6 13 10a5 5 0 1 1-10 0c0-2.5 1.4-4.5 2.7-6 .2 1.6 1 2.4 1.8 2.4C8.4 6.4 8.1 3.4 8.5 1z" fill="#ffffff" stroke="none"/>`,
  followers: `<circle cx="6.2" cy="5.5" r="2.7"/><path d="M1.2 14c.4-2.6 2.4-4 5-4s4.6 1.4 5 4"/><circle cx="11.8" cy="6.2" r="2"/><path d="M11.6 10.3c1.6.3 2.8 1.4 3.2 3.4"/>`,
}

async function graphql(query, variables) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      'Content-Type': 'application/json',
      'User-Agent': 'Sh1noaa-Manga-Telemetry',
    },
    body: JSON.stringify({ query, variables }),
  })
  if (!res.ok) throw new Error(`GitHub GraphQL HTTP ${res.status}: ${await res.text()}`)
  const json = await res.json()
  if (json.errors) throw new Error(`GitHub GraphQL error: ${JSON.stringify(json.errors)}`)
  return json.data
}

async function run() {
  if (!TOKEN) throw new Error('GITHUB_TOKEN is required')

  const meta = await graphql(
    `query($login: String!) {
      user(login: $login) {
        followers { totalCount }
        repositories(privacy: PUBLIC, ownerAffiliations: OWNER) { totalCount }
        contributionsCollection { contributionYears }
      }
    }`,
    { login: LOGIN }
  )

  const years = [...meta.user.contributionsCollection.contributionYears].sort((a, b) => a - b)
  const dayMap = new Map()

  for (const year of years) {
    const data = await graphql(
      `query($login: String!, $from: DateTime!, $to: DateTime!) {
        user(login: $login) {
          contributionsCollection(from: $from, to: $to) {
            contributionCalendar {
              weeks {
                contributionDays { date contributionCount }
              }
            }
          }
        }
      }`,
      { login: LOGIN, from: `${year}-01-01T00:00:00Z`, to: `${year}-12-31T23:59:59Z` }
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

  const totalContribs = allDays.reduce((sum, d) => sum + d.count, 0)

  let currentStreak = 0
  let idx = allDays.length - 1
  if (idx >= 0 && allDays[idx].count === 0) idx -= 1
  while (idx >= 0 && allDays[idx].count > 0) {
    currentStreak += 1
    idx -= 1
  }

  const reposCount = meta.user.repositories.totalCount
  const followersCount = meta.user.followers.totalCount

  writeFileSync(
    resolve(ASSETS, 'stats', 'repos.svg'),
    renderStatBadge({ label: 'REPOS', value: String(reposCount), iconSvg: STAT_ICONS.repos, width: 152 }),
    'utf8'
  )
  writeFileSync(
    resolve(ASSETS, 'stats', 'contribs.svg'),
    renderStatBadge({ label: 'CONTRIBS', value: String(totalContribs), iconSvg: STAT_ICONS.contribs, width: 158 }),
    'utf8'
  )
  writeFileSync(
    resolve(ASSETS, 'stats', 'streak.svg'),
    renderStatBadge({ label: 'STREAK', value: `${currentStreak}D`, iconSvg: STAT_ICONS.streak, width: 152 }),
    'utf8'
  )
  writeFileSync(
    resolve(ASSETS, 'stats', 'followers.svg'),
    renderStatBadge({ label: 'FOLLOWERS', value: String(followersCount), iconSvg: STAT_ICONS.followers, width: 158 }),
    'utf8'
  )

  console.log('Refreshed manga stats:', { reposCount, totalContribs, currentStreak, followersCount })
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
