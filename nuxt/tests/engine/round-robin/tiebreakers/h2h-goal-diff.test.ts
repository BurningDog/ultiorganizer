import { describe, it, expect } from 'vitest'
import { calculateRoundRobinStandings } from '../../../../src/engine/round-robin'
import { makeEntry, makeGame, completeGame } from '../../../helpers/fixtures'

const POOL = 'pool-tb2'
const T1 = 'team-1'
const T2 = 'team-2'
const T3 = 'team-3'

/**
 * Condition 2: Head-to-head goal differential within the tied group.
 *
 * Applied when condition 1 (H2H wins) cannot separate the group.
 * Only goals in matches between tied teams count.
 */
describe('Tiebreaker condition 2 — H2H goal differential', () => {
  it('separates circular tie by H2H goal diff when H2H wins are equal', () => {
    // Circular tie: T1 > T2 > T3 > T1 (1 H2H win each)
    // But T1 beats T2 by 10, T2 beats T3 by 5, T3 barely beats T1 by 1
    const entries = [makeEntry(T1, 1), makeEntry(T2, 2), makeEntry(T3, 3)]
    const games = [
      completeGame(makeGame(POOL, T1, T2), 15, 5),  // T1 wins by 10
      completeGame(makeGame(POOL, T2, T3), 10, 5),  // T2 wins by 5
      completeGame(makeGame(POOL, T3, T1), 6, 5),   // T3 wins by 1
    ]

    // H2H diffs:
    // T1: +10 (vs T2) - 1 (vs T3) = +9
    // T2: -10 (vs T1) + 5 (vs T3) = -5
    // T3: -5 (vs T2) + 1 (vs T1) = -4
    // Rank order: T1 (+9), T3 (-4), T2 (-5)
    const standings = calculateRoundRobinStandings(entries, games)

    // H2H diffs: T1=+9, T3=-4, T2=-5 → order: T1, T3, T2
    expect(standings[0].teamId).toBe(T1)
    expect(standings[2].teamId).toBe(T2)  // T2 has the worst H2H diff (-5)
    // Actually T3 is 2nd (-4 > -5), T2 is last
  })
})
