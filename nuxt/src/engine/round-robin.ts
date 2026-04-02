import type { Game, PoolEntry, TeamStanding } from './types'

// ─── Points ──────────────────────────────────────────────────────────────────

const WIN_POINTS = 2
const DRAW_POINTS = 1
const LOSS_POINTS = 0

// ─── Public API ──────────────────────────────────────────────────────────────

/**
 * Calculate standings for a round-robin pool.
 *
 * Returns standings sorted by rank (1 = first place).
 * Ties that cannot be resolved share the same activeRank.
 */
export function calculateRoundRobinStandings(
  entries: PoolEntry[],
  games: Game[],
): TeamStanding[] {
  if (entries.length <= 1) {
    return entries.map(e => emptyStanding(e))
  }

  const completedGames = games.filter(isComplete)
  const standings = entries.map(e => buildStanding(e, completedGames))

  // Sort: highest points first, ties broken by seed (ascending)
  standings.sort((a, b) =>
    b.points !== a.points ? b.points - a.points : a.seedRank - b.seedRank,
  )

  assignInitialRanks(standings)
  resolveAllTies(standings, completedGames)

  return standings
}

/**
 * Returns true when all games are complete and standings contain no ties.
 * Used to determine whether advancement can be triggered.
 */
export function canAdvance(standings: TeamStanding[], games: Game[]): boolean {
  const allComplete = games.every(g => g.state === 'complete' || g.state === 'forfeit')
  const noTies = !standings.some(hasTie(standings))
  return allComplete && noTies
}

// ─── Standing construction ───────────────────────────────────────────────────

function buildStanding(entry: PoolEntry, games: Game[]): TeamStanding {
  const teamGames = games.filter(g => involves(g, entry.teamId))
  let wins = 0, draws = 0, losses = 0, goalsFor = 0, goalsAgainst = 0

  for (const g of teamGames) {
    const [gf, ga] = goalsForTeam(g, entry.teamId)
    goalsFor += gf
    goalsAgainst += ga
    if (gf > ga) wins++
    else if (gf === ga) draws++
    else losses++
  }

  return {
    teamId: entry.teamId,
    seedRank: entry.seedRank,
    activeRank: 0,
    gamesPlayed: teamGames.length,
    wins,
    draws,
    losses,
    goalsFor,
    goalsAgainst,
    points: wins * WIN_POINTS + draws * DRAW_POINTS + losses * LOSS_POINTS,
  }
}

function emptyStanding(entry: PoolEntry): TeamStanding {
  return {
    teamId: entry.teamId,
    seedRank: entry.seedRank,
    activeRank: 1,
    gamesPlayed: 0,
    wins: 0, draws: 0, losses: 0,
    goalsFor: 0, goalsAgainst: 0,
    points: 0,
  }
}

// ─── Rank assignment ─────────────────────────────────────────────────────────

function assignInitialRanks(standings: TeamStanding[]): void {
  // Dense ranking: teams with equal points share the same rank
  standings[0].activeRank = 1
  for (let i = 1; i < standings.length; i++) {
    standings[i].activeRank = standings[i].points === standings[i - 1].points
      ? standings[i - 1].activeRank
      : i + 1
  }
}

// ─── Tiebreaker cascade ──────────────────────────────────────────────────────

/**
 * Five-condition cascade applied to each tied group in turn.
 * Conditions applied in order until the group is fully separated or exhausted.
 *
 * 1. H2H win record (within tied group)
 * 2. H2H goal differential (within tied group)
 * 3. Overall goal differential
 * 4. H2H goals scored (within tied group)
 * 5. Overall goals scored
 */
function resolveAllTies(standings: TeamStanding[], games: Game[]): void {
  let offset = 0
  while (offset < standings.length) {
    const tiedGroup = findTiedGroup(standings, offset)
    if (tiedGroup.length === 1) {
      offset++
      continue
    }

    resolveTiedGroup(tiedGroup, games)
    mergeBack(standings, tiedGroup, offset)
    offset += tiedGroup.length
  }
}

/**
 * A condition is a function that maps a team to a numeric score.
 * Higher score = better rank. Used to sort and detect equality.
 */
type ScoreFn = (teamId: string) => number

function resolveTiedGroup(group: TeamStanding[], games: Game[]): void {
  const teamIds = new Set(group.map(s => s.teamId))
  const h2hGames = games.filter(g => teamIds.has(g.homeTeamId) && teamIds.has(g.visitorTeamId))

  const conditions: ScoreFn[] = [
    h2hWinScore(h2hGames),
    h2hGoalDiffScore(h2hGames),
    overallGoalDiffScore(group),
    h2hGoalsScoredScore(h2hGames),
    overallGoalsScoredScore(group),
  ]

  for (const scoreFn of conditions) {
    sortAndRankByScore(group, scoreFn)
    if (isFullyResolved(group)) break
  }
}

/**
 * Sort the group by scoreFn (descending) and assign dense ranks.
 * Teams with equal scores share the same rank (tie not yet resolved).
 */
function sortAndRankByScore(group: TeamStanding[], scoreFn: ScoreFn): void {
  group.sort((a, b) => scoreFn(b.teamId) - scoreFn(a.teamId))

  const baseRank = group[0].activeRank
  group[0].activeRank = baseRank
  for (let i = 1; i < group.length; i++) {
    group[i].activeRank = scoreFn(group[i].teamId) === scoreFn(group[i - 1].teamId)
      ? group[i - 1].activeRank
      : baseRank + i
  }
}

// ─── Score functions (return numeric score for a team, higher = better) ──────

function h2hWinScore(h2hGames: Game[]): ScoreFn {
  const wins = new Map<string, number>()
  for (const g of h2hGames) {
    if (g.homeScore! > g.visitorScore!) wins.set(g.homeTeamId, (wins.get(g.homeTeamId) ?? 0) + 1)
    else if (g.visitorScore! > g.homeScore!) wins.set(g.visitorTeamId, (wins.get(g.visitorTeamId) ?? 0) + 1)
  }
  return (id) => wins.get(id) ?? 0
}

function h2hGoalDiffScore(h2hGames: Game[]): ScoreFn {
  const diff = new Map<string, number>()
  for (const g of h2hGames) {
    const d = g.homeScore! - g.visitorScore!
    diff.set(g.homeTeamId, (diff.get(g.homeTeamId) ?? 0) + d)
    diff.set(g.visitorTeamId, (diff.get(g.visitorTeamId) ?? 0) - d)
  }
  return (id) => diff.get(id) ?? 0
}

function overallGoalDiffScore(group: TeamStanding[]): ScoreFn {
  const diffMap = new Map(group.map(s => [s.teamId, s.goalsFor - s.goalsAgainst]))
  return (id) => diffMap.get(id) ?? 0
}

function h2hGoalsScoredScore(h2hGames: Game[]): ScoreFn {
  const scored = new Map<string, number>()
  for (const g of h2hGames) {
    scored.set(g.homeTeamId, (scored.get(g.homeTeamId) ?? 0) + g.homeScore!)
    scored.set(g.visitorTeamId, (scored.get(g.visitorTeamId) ?? 0) + g.visitorScore!)
  }
  return (id) => scored.get(id) ?? 0
}

function overallGoalsScoredScore(group: TeamStanding[]): ScoreFn {
  const scoredMap = new Map(group.map(s => [s.teamId, s.goalsFor]))
  return (id) => scoredMap.get(id) ?? 0
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function findTiedGroup(standings: TeamStanding[], offset: number): TeamStanding[] {
  const base = standings[offset]
  const group = [base]
  for (let i = offset + 1; i < standings.length; i++) {
    if (standings[i].activeRank === base.activeRank) group.push(standings[i])
    else break
  }
  return group
}

function mergeBack(standings: TeamStanding[], group: TeamStanding[], offset: number): void {
  for (let i = 0; i < group.length; i++) {
    standings[offset + i] = group[i]
  }
}

function isFullyResolved(group: TeamStanding[]): boolean {
  const ranks = new Set(group.map(s => s.activeRank))
  return ranks.size === group.length
}

function hasTie(standings: TeamStanding[]): (s: TeamStanding) => boolean {
  return s => standings.filter(x => x.activeRank === s.activeRank).length > 1
}

function isComplete(game: Game): boolean {
  return (game.state === 'complete' || game.state === 'forfeit') && game.countsInStandings
}

function involves(game: Game, teamId: string): boolean {
  return game.homeTeamId === teamId || game.visitorTeamId === teamId
}

function goalsForTeam(game: Game, teamId: string): [number, number] {
  if (game.homeTeamId === teamId) return [game.homeScore ?? 0, game.visitorScore ?? 0]
  return [game.visitorScore ?? 0, game.homeScore ?? 0]
}
