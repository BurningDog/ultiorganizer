import { describe, it, expect } from 'vitest'
import { compareSwissTeams } from '../../../src/engine/swiss-draw'
import type { SwissTeamStanding } from '../../../src/engine/types'

function makeSwiss(overrides: Partial<SwissTeamStanding>): SwissTeamStanding {
  return {
    teamId: 'x',
    seedRank: 1,
    activeRank: 1,
    gamesPlayed: 1,
    wins: 0,
    opponentVpAverage: 0,
    goalDifferential: 0,
    goalsScored: 0,
    ...overrides,
  }
}

describe('Swiss draw comparison — Round 1 (both teams have 1 game)', () => {
  it('sorts by wins first', () => {
    const winner = makeSwiss({ teamId: 'w', wins: 1 })
    const loser = makeSwiss({ teamId: 'l', wins: 0 })
    expect(compareSwissTeams(winner, loser)).toBeLessThan(0)
    expect(compareSwissTeams(loser, winner)).toBeGreaterThan(0)
  })

  it('falls back to goal differential when wins are equal', () => {
    const better = makeSwiss({ teamId: 'b', wins: 1, goalDifferential: 10 })
    const worse = makeSwiss({ teamId: 'w', wins: 1, goalDifferential: 5 })
    expect(compareSwissTeams(better, worse)).toBeLessThan(0)
  })

  it('falls back to goals scored when wins and diff are equal', () => {
    const more = makeSwiss({ wins: 1, goalDifferential: 5, goalsScored: 15 })
    const less = makeSwiss({ wins: 1, goalDifferential: 5, goalsScored: 10 })
    expect(compareSwissTeams(more, less)).toBeLessThan(0)
  })

  it('returns 0 when all factors are equal', () => {
    const a = makeSwiss({ wins: 1, goalDifferential: 5, goalsScored: 10 })
    const b = makeSwiss({ wins: 1, goalDifferential: 5, goalsScored: 10 })
    expect(compareSwissTeams(a, b)).toBe(0)
  })
})
