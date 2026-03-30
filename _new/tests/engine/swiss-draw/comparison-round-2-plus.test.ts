import { describe, it, expect } from 'vitest'
import { compareSwissTeams } from '../../../src/engine/swiss-draw'
import type { SwissTeamStanding } from '../../../src/engine/types'

function makeSwiss(overrides: Partial<SwissTeamStanding>): SwissTeamStanding {
  return {
    teamId: 'x',
    seedRank: 1,
    activeRank: 1,
    gamesPlayed: 2,
    wins: 0,
    opponentVpAverage: 0,
    goalDifferential: 0,
    goalsScored: 0,
    ...overrides,
  }
}

describe('Swiss draw comparison — Round 2+ (teams have 2+ games)', () => {
  it('sorts by games played first (more games ranks ahead)', () => {
    const more = makeSwiss({ gamesPlayed: 3, wins: 0 })
    const less = makeSwiss({ gamesPlayed: 2, wins: 2 })
    expect(compareSwissTeams(more, less)).toBeLessThan(0)
  })

  it('falls back to wins when games played is equal', () => {
    const winner = makeSwiss({ gamesPlayed: 2, wins: 2 })
    const loser = makeSwiss({ gamesPlayed: 2, wins: 1 })
    expect(compareSwissTeams(winner, loser)).toBeLessThan(0)
  })

  it('falls back to opponent VP average when wins are equal', () => {
    const stronger = makeSwiss({ gamesPlayed: 2, wins: 1, opponentVpAverage: 1.5 })
    const weaker = makeSwiss({ gamesPlayed: 2, wins: 1, opponentVpAverage: 0.5 })
    expect(compareSwissTeams(stronger, weaker)).toBeLessThan(0)
  })

  it('falls back to goals scored when all prior factors equal', () => {
    const more = makeSwiss({ gamesPlayed: 2, wins: 1, opponentVpAverage: 1.0, goalsScored: 20 })
    const less = makeSwiss({ gamesPlayed: 2, wins: 1, opponentVpAverage: 1.0, goalsScored: 15 })
    expect(compareSwissTeams(more, less)).toBeLessThan(0)
  })

  it('does NOT use goal differential in round 2+ (unlike round 1)', () => {
    // Two teams with same games, wins, opp VP average, goals scored
    // but different goal differential — should still be 0 (no round 2+ diff condition)
    const a = makeSwiss({ gamesPlayed: 2, wins: 1, opponentVpAverage: 1.0, goalsScored: 15, goalDifferential: 10 })
    const b = makeSwiss({ gamesPlayed: 2, wins: 1, opponentVpAverage: 1.0, goalsScored: 15, goalDifferential: 2 })
    expect(compareSwissTeams(a, b)).toBe(0)
  })
})
