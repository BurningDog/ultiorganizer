import { describe, it, expect } from 'vitest'
import { arrangeSwissPairings } from '../../../src/engine/swiss-draw'
import type { SwissTeamStanding } from '../../../src/engine/types'
import { makeGame, completeGame } from '../../helpers/fixtures'

function makeSwiss(teamId: string, activeRank: number): SwissTeamStanding {
  return {
    teamId,
    seedRank: activeRank,
    activeRank,
    gamesPlayed: 1,
    wins: 0,
    opponentVpAverage: 0,
    goalDifferential: 0,
    goalsScored: 0,
  }
}

const POOL = 'pool-sw'

describe('Swiss draw — duplicate game avoidance', () => {
  it('returns pairs without rematches when no prior games', () => {
    const standings = [
      makeSwiss('T1', 1), makeSwiss('T2', 2),
      makeSwiss('T3', 3), makeSwiss('T4', 4),
    ]
    const result = arrangeSwissPairings(standings, [])

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.pairs).toHaveLength(2)
  })

  it('avoids a rematch by swapping adjacent pair member', () => {
    const standings = [
      makeSwiss('T1', 1), makeSwiss('T2', 2),
      makeSwiss('T3', 3), makeSwiss('T4', 4),
    ]
    // T1 and T2 have already played
    const played = [completeGame(makeGame(POOL, 'T1', 'T2'), 10, 5)]

    const result = arrangeSwissPairings(standings, played)

    expect(result.ok).toBe(true)
    if (!result.ok) return

    // T1 should not be paired with T2
    const rematch = result.pairs.some(
      ([a, b]) => (a === 'T1' && b === 'T2') || (a === 'T2' && b === 'T1'),
    )
    expect(rematch).toBe(false)
  })

  it('returns rematch_unavoidable when field is too small to avoid rematches', () => {
    // Only 2 teams — they must rematch
    const standings = [makeSwiss('T1', 1), makeSwiss('T2', 2)]
    const played = [completeGame(makeGame(POOL, 'T1', 'T2'), 10, 5)]

    const result = arrangeSwissPairings(standings, played)

    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.reason).toBe('rematch_unavoidable')
  })

  it('produces exactly count/2 pairs for an even number of teams', () => {
    const standings = [
      makeSwiss('T1', 1), makeSwiss('T2', 2),
      makeSwiss('T3', 3), makeSwiss('T4', 4),
      makeSwiss('T5', 5), makeSwiss('T6', 6),
    ]
    const result = arrangeSwissPairings(standings, [])

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.pairs).toHaveLength(3)
  })
})
