import type { Game, PoolEntry, TeamStanding } from './types'

// ─── Public API ──────────────────────────────────────────────────────────────

export interface PlayoffStanding {
  teamId: string
  seedRank: number
  activeRank: number
  receivedBye: boolean
}

export interface PlayoffResult {
  standings: PlayoffStanding[]
  advancementReady: string[] // teamIds whose games are complete and can advance
}

/**
 * Calculate standings for a playoff pool.
 *
 * Teams are sorted by activeRank and paired (1v2, 3v4, …).
 * H2H wins determine rank within each pair.
 * Ties (equal wins) leave the pair's ranks unchanged.
 */
export function calculatePlayoffStandings(
  entries: PoolEntry[],
  games: Game[],
  previousByes: Set<string> = new Set(),
): PlayoffResult {
  if (entries.length < 2) {
    return {
      standings: entries.map((e, i) => ({
        teamId: e.teamId,
        seedRank: e.seedRank,
        activeRank: e.activeRank || i + 1,
        receivedBye: false,
      })),
      advancementReady: [],
    }
  }

  const standings: PlayoffStanding[] = entries
    .slice()
    .sort((a, b) => a.activeRank - b.activeRank)
    .map(e => ({ teamId: e.teamId, seedRank: e.seedRank, activeRank: e.activeRank, receivedBye: false }))

  const advancementReady: string[] = []
  const completedGames = games.filter(g => g.state === 'complete' || g.state === 'forfeit')

  const teamCount = standings.length
  const hasByeTeam = teamCount % 2 === 1

  // Process pairs
  for (let i = 0; i < teamCount - (hasByeTeam ? 1 : 0); i += 2) {
    const a = standings[i]
    const b = standings[i + 1]
    const { aWins, bWins } = countH2hWins(a.teamId, b.teamId, completedGames)

    if (aWins > bWins) {
      a.activeRank = i + 1
      b.activeRank = i + 2
    } else if (bWins > aWins) {
      b.activeRank = i + 1
      a.activeRank = i + 2
    }
    // Equal wins: ranks unchanged (decisive game still pending)

    if (gamesLeft(a.teamId, games) === 0) advancementReady.push(a.teamId)
    if (gamesLeft(b.teamId, games) === 0) advancementReady.push(b.teamId)
  }

  // Handle bye (odd team count)
  if (hasByeTeam) {
    const byeTeam = standings[teamCount - 1]
    byeTeam.activeRank = teamCount
    byeTeam.receivedBye = true
    advancementReady.push(byeTeam.teamId)
  }

  return { standings, advancementReady }
}

/**
 * Validates that no incoming team has already received a bye,
 * when the pool has an odd number of teams.
 * Returns the teamId that would get a second bye, or null if safe.
 */
export function detectConsecutiveBye(
  entries: PoolEntry[],
  previousByes: Set<string>,
): string | null {
  if (entries.length % 2 === 0) return null
  // Last team in rank order receives the bye
  const sorted = entries.slice().sort((a, b) => a.activeRank - b.activeRank)
  const byeCandidate = sorted[sorted.length - 1]
  return previousByes.has(byeCandidate.teamId) ? byeCandidate.teamId : null
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function countH2hWins(
  teamAId: string,
  teamBId: string,
  games: Game[],
): { aWins: number; bWins: number } {
  let aWins = 0
  let bWins = 0

  for (const g of games) {
    const isH2h =
      (g.homeTeamId === teamAId && g.visitorTeamId === teamBId) ||
      (g.homeTeamId === teamBId && g.visitorTeamId === teamAId)

    if (!isH2h || g.homeScore === g.visitorScore) continue

    const homeWon = g.homeScore! > g.visitorScore!
    if (g.homeTeamId === teamAId) {
      if (homeWon) aWins++; else bWins++
    } else {
      if (homeWon) bWins++; else aWins++
    }
  }

  return { aWins, bWins }
}

function gamesLeft(teamId: string, games: Game[]): number {
  return games.filter(
    g =>
      (g.homeTeamId === teamId || g.visitorTeamId === teamId) &&
      g.state !== 'complete' &&
      g.state !== 'forfeit',
  ).length
}
