import type { Game, PoolEntry, Team } from '../../src/engine/types'

let _id = 0
export const nextId = () => `id-${++_id}`

export function makeTeam(overrides: Partial<Team> = {}): Team {
  return {
    id: nextId(),
    name: 'Team ' + nextId(),
    abbreviation: 'T',
    isBye: false,
    ...overrides,
  }
}

export function makeEntry(teamId: string, seedRank: number, activeRank = seedRank): PoolEntry {
  return { teamId, seedRank, activeRank }
}

export function makeGame(
  poolId: string,
  homeTeamId: string,
  visitorTeamId: string,
  overrides: Partial<Game> = {},
): Game {
  return {
    id: nextId(),
    poolId,
    homeTeamId,
    visitorTeamId,
    homeScore: null,
    visitorScore: null,
    state: 'unplayed',
    countsInStandings: true,
    ...overrides,
  }
}

export function completeGame(game: Game, homeScore: number, visitorScore: number): Game {
  return { ...game, homeScore, visitorScore, state: 'complete' }
}
