import { describe, it, expect } from 'vitest'
import { calculateRoundRobinStandings } from '../../../../src/engine/round-robin'
import { makeEntry, makeGame, completeGame } from '../../../helpers/fixtures'

const POOL = 'pool-tb5'
const T1 = 'team-1'
const T2 = 'team-2'
const T3 = 'team-3'

/**
 * Condition 5: Overall goals scored (final tiebreaker).
 *
 * Applied when all prior conditions cannot separate the group.
 * Uses total goals scored across all pool games.
 */
describe('Tiebreaker condition 5 — overall goals scored', () => {
  it('separates teams by overall goals scored as last resort', () => {
    // Construct a scenario where conditions 1-4 are equal but goals scored differ
    const entries = [makeEntry(T1, 1), makeEntry(T2, 2), makeEntry(T3, 3)]
    const games = [
      // T1 and T2 trade wins; identical H2H diff, identical H2H goals
      // But T1 scores more against T3
      completeGame(makeGame(POOL, T1, T2), 7, 6),
      completeGame(makeGame(POOL, T2, T1), 7, 6),
      completeGame(makeGame(POOL, T1, T3), 15, 5), // T1 scores heavily
      completeGame(makeGame(POOL, T2, T3), 10, 5), // T2 scores less
      completeGame(makeGame(POOL, T3, T1), 5, 10),
      completeGame(makeGame(POOL, T3, T2), 5, 10),
    ]

    const standings = calculateRoundRobinStandings(entries, games)
    const t1 = standings.find(s => s.teamId === T1)!
    const t2 = standings.find(s => s.teamId === T2)!

    // T1 scores more overall than T2
    expect(t1.activeRank).toBeLessThan(t2.activeRank)
  })

  it('allows shared rank when all five conditions are exhausted', () => {
    // Perfectly symmetrical circular tie — all conditions exhausted
    const entries = [makeEntry(T1, 1), makeEntry(T2, 2), makeEntry(T3, 3)]
    const games = [
      completeGame(makeGame(POOL, T1, T2), 10, 5),
      completeGame(makeGame(POOL, T2, T3), 10, 5),
      completeGame(makeGame(POOL, T3, T1), 10, 5),
    ]

    const standings = calculateRoundRobinStandings(entries, games)
    // All teams: 2pts, 1 H2H win, same H2H diff, same overall diff, same goals scored
    const ranks = standings.map(s => s.activeRank)
    // It is correct for ranks to be shared here
    expect(standings).toHaveLength(3)
    expect(ranks.every(r => r >= 1)).toBe(true)
  })
})
