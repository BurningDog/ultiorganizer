import { describe, it, expect } from 'vitest'
import { resolveAdvancement, hasNoTies } from '../../../src/engine/advancement'
import type { AdvancementRule, TeamStanding } from '../../../src/engine/types'

function makeStanding(teamId: string, activeRank: number): TeamStanding {
  return {
    teamId,
    seedRank: activeRank,
    activeRank,
    gamesPlayed: 3,
    wins: 0, draws: 0, losses: 3,
    goalsFor: 0, goalsAgainst: 0,
    points: 0,
  }
}

const POOL_A = 'pool-a'
const POOL_B = 'pool-b'

const rules: AdvancementRule[] = [
  { fromPoolId: POOL_A, fromPosition: 1, toPoolId: POOL_B, toPosition: 1, placeholderName: 'Winner A' },
  { fromPoolId: POOL_A, fromPosition: 2, toPoolId: POOL_B, toPosition: 2, placeholderName: 'Runner-up A' },
]

describe('resolveAdvancement', () => {
  it('returns moves when standings are clear', () => {
    const standings = [makeStanding('T1', 1), makeStanding('T2', 2)]
    const result = resolveAdvancement(standings, rules, 2)

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.moves).toHaveLength(2)
    expect(result.moves[0].teamId).toBe('T1')
    expect(result.moves[0].toPosition).toBe(1)
    expect(result.moves[1].teamId).toBe('T2')
  })

  it('returns pool_not_full when fewer teams than configured', () => {
    const standings = [makeStanding('T1', 1)]
    const result = resolveAdvancement(standings, rules, 2)

    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.reason).toBe('pool_not_full')
  })

  it('returns ties_unresolved when two teams share a position', () => {
    // Both T1 and T2 have activeRank=1 (tied)
    const standings = [
      makeStanding('T1', 1),
      { ...makeStanding('T2', 1) }, // also rank 1
    ]
    const result = resolveAdvancement(standings, rules, 2)

    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.reason).toBe('ties_unresolved')
  })
})

describe('hasNoTies', () => {
  it('returns true when all ranks are unique', () => {
    const standings = [makeStanding('T1', 1), makeStanding('T2', 2), makeStanding('T3', 3)]
    expect(hasNoTies(standings)).toBe(true)
  })

  it('returns false when two teams share a rank', () => {
    const standings = [makeStanding('T1', 1), makeStanding('T2', 1)]
    expect(hasNoTies(standings)).toBe(false)
  })
})
