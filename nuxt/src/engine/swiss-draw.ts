import type { Game, PoolEntry, SwissTeamStanding } from './types'

// ─── Public API ──────────────────────────────────────────────────────────────

/**
 * Calculate standings for a Swiss draw pool.
 *
 * Ties are permitted — there is no cascade. Shared ranks are retained.
 */
export function calculateSwissStandings(
  entries: PoolEntry[],
  games: Game[],
): SwissTeamStanding[] {
  if (entries.length <= 1) {
    return entries.map((e, i) => emptySwissStanding(e))
  }

  const completedGames = games.filter(g => g.state === 'complete' || g.state === 'forfeit')
  const standings = entries.map(e => buildSwissStanding(e, completedGames, entries, completedGames))

  // Sort: teams with more games first, then apply comparison function
  const sorted = stableSort(standings, compareSwissTeams)
  assignSwissRanks(sorted)

  return sorted
}

/**
 * Arrange pairings for the next Swiss draw round, avoiding rematches.
 *
 * Returns ok:true with ordered pairs, or ok:false with a reason.
 * Tries forward direction first, then reverse if forward fails.
 */
export function arrangeSwissPairings(
  standings: SwissTeamStanding[],
  playedGames: Game[],
): SwissPairingResult {
  const sorted = standings.slice().sort((a, b) => a.activeRank - b.activeRank)

  const forward = tryArrange(sorted, playedGames, 'forward')
  if (forward.ok) return forward

  const reverse = tryArrange(sorted, playedGames, 'reverse')
  if (reverse.ok) return reverse

  return { ok: false, reason: 'rematch_unavoidable' }
}

export type SwissPairingResult =
  | { ok: true; pairs: Array<[string, string]> }
  | { ok: false; reason: 'rematch_unavoidable' }

// ─── Standing construction ───────────────────────────────────────────────────

function buildSwissStanding(
  entry: PoolEntry,
  completedGames: Game[],
  allEntries: PoolEntry[],
  allGames: Game[],
): SwissTeamStanding {
  const teamGames = completedGames.filter(g => involves(g, entry.teamId))
  let wins = 0, goalsFor = 0, goalsAgainst = 0

  for (const g of teamGames) {
    const [gf, ga] = goalsForTeam(g, entry.teamId)
    goalsFor += gf
    goalsAgainst += ga
    if (gf > ga) wins++
  }

  const opponentVpAverage = calcOpponentVpAverage(entry.teamId, teamGames, allEntries, allGames)

  return {
    teamId: entry.teamId,
    seedRank: entry.seedRank,
    activeRank: entry.activeRank || entry.seedRank,
    gamesPlayed: teamGames.length,
    wins,
    opponentVpAverage,
    goalDifferential: goalsFor - goalsAgainst,
    goalsScored: goalsFor,
  }
}

function emptySwissStanding(entry: PoolEntry): SwissTeamStanding {
  return {
    teamId: entry.teamId,
    seedRank: entry.seedRank,
    activeRank: entry.seedRank,
    gamesPlayed: 0,
    wins: 0,
    opponentVpAverage: 0,
    goalDifferential: 0,
    goalsScored: 0,
  }
}

function calcOpponentVpAverage(
  teamId: string,
  teamGames: Game[],
  allEntries: PoolEntry[],
  allGames: Game[],
): number {
  if (teamGames.length === 0) return 0

  let totalOpponentWins = 0
  for (const g of teamGames) {
    const opponentId = g.homeTeamId === teamId ? g.visitorTeamId : g.homeTeamId
    const opponentGames = allGames.filter(og => involves(og, opponentId))
    const opponentWins = opponentGames.filter(og => {
      const [gf, ga] = goalsForTeam(og, opponentId)
      return gf > ga
    }).length
    totalOpponentWins += opponentWins
  }

  return totalOpponentWins / teamGames.length
}

// ─── Comparison function ─────────────────────────────────────────────────────

/**
 * Round 1 (both teams have exactly 1 game):
 *   1. wins desc  2. goal diff desc  3. goals scored desc
 *
 * Round 2+:
 *   1. games played desc  2. wins desc  3. opponent VP avg desc  4. goals scored desc
 */
export function compareSwissTeams(a: SwissTeamStanding, b: SwissTeamStanding): number {
  const isRoundOne = a.gamesPlayed === 1 && b.gamesPlayed === 1

  if (isRoundOne) {
    if (b.wins !== a.wins) return b.wins - a.wins
    if (b.goalDifferential !== a.goalDifferential) return b.goalDifferential - a.goalDifferential
    if (b.goalsScored !== a.goalsScored) return b.goalsScored - a.goalsScored
    return 0
  }

  if (b.gamesPlayed !== a.gamesPlayed) return b.gamesPlayed - a.gamesPlayed
  if (b.wins !== a.wins) return b.wins - a.wins
  if (b.opponentVpAverage !== a.opponentVpAverage) return b.opponentVpAverage - a.opponentVpAverage
  if (b.goalsScored !== a.goalsScored) return b.goalsScored - a.goalsScored
  return 0
}

function assignSwissRanks(standings: SwissTeamStanding[]): void {
  standings[0].activeRank = 1
  for (let i = 1; i < standings.length; i++) {
    const prev = standings[i - 1]
    const curr = standings[i]
    curr.activeRank = compareSwissTeams(prev, curr) !== 0 ? i + 1 : prev.activeRank
  }
}

// ─── Pairing arrangement ─────────────────────────────────────────────────────

function tryArrange(
  sorted: SwissTeamStanding[],
  playedGames: Game[],
  direction: 'forward' | 'reverse',
): SwissPairingResult {
  const teams = sorted.map(s => s.teamId)
  const maxIterations = teams.length * 2
  let iterations = 0

  const forward = direction === 'forward'
  const start = forward ? 0 : teams.length - 2
  const step = forward ? 2 : -2
  const end = forward ? teams.length : -2

  for (let i = start; forward ? i < end : i >= 0; i += step) {
    if (iterations++ > maxIterations) return { ok: false, reason: 'rematch_unavoidable' }

    if (teamsHavePlayed(teams[i], teams[i + 1], playedGames)) {
      const swapIdx = findUnplayed(teams[i], i + (forward ? 2 : -2), teams, playedGames, forward)
      if (swapIdx === -1) return { ok: false, reason: 'rematch_unavoidable' }
      // Swap teams[i+1] with teams[swapIdx]
      ;[teams[i + 1], teams[swapIdx]] = [teams[swapIdx], teams[i + 1]]
    }
  }

  const pairs: Array<[string, string]> = []
  for (let i = 0; i < teams.length - 1; i += 2) {
    pairs.push([teams[i], teams[i + 1]])
  }

  return { ok: true, pairs }
}

function findUnplayed(
  teamId: string,
  startIdx: number,
  teams: string[],
  playedGames: Game[],
  forward: boolean,
): number {
  const step = forward ? 1 : -1
  for (let i = startIdx; forward ? i < teams.length : i >= 0; i += step) {
    if (!teamsHavePlayed(teamId, teams[i], playedGames)) return i
  }
  return -1
}

function teamsHavePlayed(teamAId: string, teamBId: string, games: Game[]): boolean {
  return games.some(
    g =>
      (g.homeTeamId === teamAId && g.visitorTeamId === teamBId) ||
      (g.homeTeamId === teamBId && g.visitorTeamId === teamAId),
  )
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function involves(game: Game, teamId: string): boolean {
  return game.homeTeamId === teamId || game.visitorTeamId === teamId
}

function goalsForTeam(game: Game, teamId: string): [number, number] {
  if (game.homeTeamId === teamId) return [game.homeScore ?? 0, game.visitorScore ?? 0]
  return [game.visitorScore ?? 0, game.homeScore ?? 0]
}

function stableSort<T>(arr: T[], compareFn: (a: T, b: T) => number): T[] {
  return arr
    .map((item, index) => ({ item, index }))
    .sort((a, b) => compareFn(a.item, b.item) || a.index - b.index)
    .map(({ item }) => item)
}
