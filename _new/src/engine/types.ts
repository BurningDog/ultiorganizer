// ─── Domain Types ────────────────────────────────────────────────────────────

export type DivisionType =
  | 'open' | 'women' | 'mixed'
  | 'masters_open' | 'masters_women' | 'masters_mixed' | 'grand_masters'
  | 'u19_open' | 'u19_women' | 'u19_mixed'
  | 'u23_open' | 'u23_women' | 'u23_mixed'

export type PoolType = 'round_robin' | 'playoff' | 'swiss_draw' | 'cross_match'

export type GameState = 'unplayed' | 'ongoing' | 'complete' | 'forfeit'

export interface Team {
  id: string
  name: string
  abbreviation: string
  isBye: boolean // false = real team, true = BYE pseudo-team
}

export interface PoolEntry {
  teamId: string
  seedRank: number   // initial seeding, 1-based, set at pool creation
  activeRank: number // current standing, updated as games complete
}

export interface Game {
  id: string
  poolId: string
  homeTeamId: string
  visitorTeamId: string
  homeScore: number | null
  visitorScore: number | null
  state: GameState
  countsInStandings: boolean
}

export interface Pool {
  id: string
  divisionId: string
  type: PoolType
  name: string
  ordering: number
  isVisible: boolean
  isContinuingPool: boolean
  isPlacementPool: boolean
  followerPoolId: string | null
  triggerMovesWhenComplete: boolean
  // Swiss draw BYE game defaults
  forfeitScoreHome: number
  forfeitScoreAway: number
}

export interface AdvancementRule {
  fromPoolId: string
  fromPosition: number // 1-based rank in source pool
  toPoolId: string
  toPosition: number   // seeding in destination pool
  placeholderName: string
}

// ─── Standings ───────────────────────────────────────────────────────────────

export interface TeamStanding {
  teamId: string
  seedRank: number
  activeRank: number
  gamesPlayed: number
  wins: number
  draws: number
  losses: number
  goalsFor: number
  goalsAgainst: number
  points: number // wins*2 + draws*1
}

// ─── Swiss draw specific ─────────────────────────────────────────────────────

export interface SwissTeamStanding {
  teamId: string
  seedRank: number
  activeRank: number
  gamesPlayed: number
  wins: number
  opponentVpAverage: number
  goalDifferential: number
  goalsScored: number
}

// ─── Advancement ─────────────────────────────────────────────────────────────

export type AdvancementResult =
  | { ok: true; moves: ResolvedMove[] }
  | { ok: false; reason: 'ties_unresolved' | 'rematch_unavoidable' | 'pool_not_full' }

export interface ResolvedMove {
  teamId: string
  fromPoolId: string
  fromPosition: number
  toPoolId: string
  toPosition: number
}
