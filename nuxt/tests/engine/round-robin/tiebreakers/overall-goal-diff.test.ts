import { describe, it, expect } from 'vitest'
import { calculateRoundRobinStandings } from '../../../../src/engine/round-robin'
import { makeEntry, makeGame, completeGame } from '../../../helpers/fixtures'

const POOL = 'pool-tb3'
const T1 = 'team-1'
const T2 = 'team-2'
const T3 = 'team-3'

/**
 * Condition 3: Overall goal differential (all pool games, not just H2H).
 *
 * Applied when conditions 1 and 2 cannot separate the tied group.
 */
describe('Tiebreaker condition 3 — overall goal differential', () => {
  it('separates teams by overall goal diff when H2H is identical', () => {
    // T1 and T2 each win their H2H game by 1 goal, and draw vs T3
    // But T1 has much better goal diff vs T3
    const entries = [makeEntry(T1, 1), makeEntry(T2, 2), makeEntry(T3, 3)]
    const games = [
      completeGame(makeGame(POOL, T1, T2), 6, 5),   // T1 beats T2 by 1
      completeGame(makeGame(POOL, T2, T1), 6, 5),   // T2 beats T1 by 1 (second game)
      completeGame(makeGame(POOL, T1, T3), 15, 0),  // T1 big win vs T3
      completeGame(makeGame(POOL, T2, T3), 6, 5),   // T2 small win vs T3
    ]

    // T1 and T2 equal on points and H2H (1 win each); overall diff decides
    const standings = calculateRoundRobinStandings(entries, games)
    const t1 = standings.find(s => s.teamId === T1)!
    const t2 = standings.find(s => s.teamId === T2)!

    expect(t1.activeRank).toBeLessThan(t2.activeRank)
  })
})
