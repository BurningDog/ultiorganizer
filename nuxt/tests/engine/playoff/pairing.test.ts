import { describe, it, expect } from 'vitest'
import { calculatePlayoffStandings } from '../../../src/engine/playoff'
import { makeEntry, makeGame, completeGame } from '../../helpers/fixtures'

const POOL = 'pool-po'
const T1 = 'team-1'
const T2 = 'team-2'
const T3 = 'team-3'
const T4 = 'team-4'

describe('calculatePlayoffStandings — pairing', () => {
  it('ranks winner above loser in a pair', () => {
    const entries = [makeEntry(T1, 1, 1), makeEntry(T2, 2, 2)]
    const game = completeGame(makeGame(POOL, T1, T2), 10, 5)

    const { standings } = calculatePlayoffStandings(entries, [game])

    expect(standings.find(s => s.teamId === T1)!.activeRank).toBe(1)
    expect(standings.find(s => s.teamId === T2)!.activeRank).toBe(2)
  })

  it('leaves ranks unchanged when no games played yet', () => {
    const entries = [makeEntry(T1, 1, 1), makeEntry(T2, 2, 2)]
    const game = makeGame(POOL, T1, T2)

    const { standings } = calculatePlayoffStandings(entries, [game])

    expect(standings.find(s => s.teamId === T1)!.activeRank).toBe(1)
    expect(standings.find(s => s.teamId === T2)!.activeRank).toBe(2)
  })

  it('handles two pairs independently', () => {
    const entries = [
      makeEntry(T1, 1, 1), makeEntry(T2, 2, 2),
      makeEntry(T3, 3, 3), makeEntry(T4, 4, 4),
    ]
    const games = [
      completeGame(makeGame(POOL, T1, T2), 5, 10), // T2 wins pair 1
      completeGame(makeGame(POOL, T3, T4), 10, 5), // T3 wins pair 2
    ]

    const { standings } = calculatePlayoffStandings(entries, games)

    expect(standings.find(s => s.teamId === T2)!.activeRank).toBe(1)
    expect(standings.find(s => s.teamId === T1)!.activeRank).toBe(2)
    expect(standings.find(s => s.teamId === T3)!.activeRank).toBe(3)
    expect(standings.find(s => s.teamId === T4)!.activeRank).toBe(4)
  })

  it('counts wins across multiple H2H games (best-of series)', () => {
    const entries = [makeEntry(T1, 1, 1), makeEntry(T2, 2, 2)]
    const games = [
      completeGame(makeGame(POOL, T1, T2), 10, 5), // T1 wins game 1
      completeGame(makeGame(POOL, T1, T2), 10, 5), // T1 wins game 2
    ]

    const { standings } = calculatePlayoffStandings(entries, games)

    expect(standings.find(s => s.teamId === T1)!.activeRank).toBe(1)
  })
})
