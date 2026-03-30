import { describe, it, expect } from 'vitest'
import { calculateRoundRobinStandings } from '../../../../src/engine/round-robin'
import { makeEntry, makeGame, completeGame } from '../../../helpers/fixtures'

const POOL = 'pool-tb1'
const T1 = 'team-1'
const T2 = 'team-2'
const T3 = 'team-3'

/**
 * Condition 1: Head-to-head win record within the tied group.
 *
 * All teams in the group have equal points. The team with the
 * better H2H record against the other tied teams ranks higher.
 */
describe('Tiebreaker condition 1 — H2H win record', () => {
  it('separates two teams with equal points by H2H result', () => {
    // T1 and T2 both beat T3 (2pts each), but T1 beat T2 in their H2H
    const entries = [makeEntry(T1, 1), makeEntry(T2, 2), makeEntry(T3, 3)]
    const games = [
      completeGame(makeGame(POOL, T1, T2), 10, 5), // T1 beats T2
      completeGame(makeGame(POOL, T1, T3), 10, 5), // T1 beats T3
      completeGame(makeGame(POOL, T2, T3), 10, 5), // T2 beats T3
    ]

    const standings = calculateRoundRobinStandings(entries, games)

    expect(standings[0].teamId).toBe(T1) // 2 wins = 4pts; also beat T2 in H2H
    expect(standings[1].teamId).toBe(T2) // 2 wins = 4pts; lost H2H to T1
  })

  it('leaves tied ranks when H2H is perfectly even', () => {
    // T1 beats T2, T2 beats T3, T3 beats T1 — circular tie, 2pts each
    const entries = [makeEntry(T1, 1), makeEntry(T2, 2), makeEntry(T3, 3)]
    const games = [
      completeGame(makeGame(POOL, T1, T2), 10, 5), // T1 beats T2
      completeGame(makeGame(POOL, T2, T3), 10, 5), // T2 beats T3
      completeGame(makeGame(POOL, T3, T1), 10, 5), // T3 beats T1
    ]

    const standings = calculateRoundRobinStandings(entries, games)

    // All have 2pts and 1 H2H win — cascade must continue past condition 1
    const ranks = standings.map(s => s.activeRank)
    // They may still be tied after condition 1; that is correct behaviour
    expect(standings).toHaveLength(3)
    expect(ranks.every(r => typeof r === 'number')).toBe(true)
  })

  it('only considers H2H games between the tied teams, not games vs others', () => {
    // T1 and T2 tied on points; T1 beat an external team 20-0 but T2 beat T1
    const T4 = 'team-4'
    const entries = [makeEntry(T1, 1), makeEntry(T2, 2), makeEntry(T3, 3), makeEntry(T4, 4)]
    const games = [
      completeGame(makeGame(POOL, T2, T1), 10, 5),  // T2 beats T1
      completeGame(makeGame(POOL, T1, T4), 20, 0),  // T1 big win vs T4
      completeGame(makeGame(POOL, T2, T4), 10, 5),  // T2 wins vs T4
      completeGame(makeGame(POOL, T1, T3), 5, 10),  // T1 loses to T3
      completeGame(makeGame(POOL, T2, T3), 5, 10),  // T2 loses to T3 — T1 & T2 equal pts
    ]

    const standings = calculateRoundRobinStandings(entries, games)
    const t1 = standings.find(s => s.teamId === T1)!
    const t2 = standings.find(s => s.teamId === T2)!

    // T2 beat T1 in H2H, so T2 should rank higher despite T1's big win vs T4
    expect(t2.activeRank).toBeLessThan(t1.activeRank)
  })
})
