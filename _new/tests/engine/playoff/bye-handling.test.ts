import { describe, it, expect } from 'vitest'
import { calculatePlayoffStandings, detectConsecutiveBye } from '../../../src/engine/playoff'
import { makeEntry, makeGame } from '../../helpers/fixtures'

const POOL = 'pool-bye'
const T1 = 'team-1'
const T2 = 'team-2'
const T3 = 'team-3'

describe('Playoff — bye handling (odd number of teams)', () => {
  it('assigns the bye to the last-ranked team', () => {
    const entries = [makeEntry(T1, 1, 1), makeEntry(T2, 2, 2), makeEntry(T3, 3, 3)]
    const games = [makeGame(POOL, T1, T2)]

    const { standings } = calculatePlayoffStandings(entries, games)
    const byeTeam = standings.find(s => s.receivedBye)

    expect(byeTeam?.teamId).toBe(T3)
    expect(byeTeam?.activeRank).toBe(3)
  })

  it('includes the bye team in advancementReady immediately', () => {
    const entries = [makeEntry(T1, 1, 1), makeEntry(T2, 2, 2), makeEntry(T3, 3, 3)]

    const { advancementReady } = calculatePlayoffStandings(entries, [])

    expect(advancementReady).toContain(T3)
  })

  it('marks receivedBye=false for all teams when even count', () => {
    const entries = [makeEntry(T1, 1, 1), makeEntry(T2, 2, 2)]
    const { standings } = calculatePlayoffStandings(entries, [])

    expect(standings.every(s => !s.receivedBye)).toBe(true)
  })
})

describe('detectConsecutiveBye', () => {
  it('returns null when pool has even number of teams', () => {
    const entries = [makeEntry(T1, 1, 1), makeEntry(T2, 2, 2)]
    expect(detectConsecutiveBye(entries, new Set([T1]))).toBeNull()
  })

  it('returns the teamId when the bye candidate already had a bye', () => {
    const entries = [makeEntry(T1, 1, 1), makeEntry(T2, 2, 2), makeEntry(T3, 3, 3)]
    const previousByes = new Set([T3]) // T3 already had a bye

    expect(detectConsecutiveBye(entries, previousByes)).toBe(T3)
  })

  it('returns null when the bye candidate has not had a previous bye', () => {
    const entries = [makeEntry(T1, 1, 1), makeEntry(T2, 2, 2), makeEntry(T3, 3, 3)]
    const previousByes = new Set([T1])

    expect(detectConsecutiveBye(entries, previousByes)).toBeNull()
  })
})
