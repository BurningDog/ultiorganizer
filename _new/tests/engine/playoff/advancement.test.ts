import { describe, it, expect } from 'vitest'
import { calculatePlayoffStandings } from '../../../src/engine/playoff'
import { makeEntry, makeGame, completeGame } from '../../helpers/fixtures'

const POOL = 'pool-pa'
const T1 = 'team-1'
const T2 = 'team-2'

describe('Playoff — advancement readiness', () => {
  it('marks teams as ready when they have no remaining games', () => {
    const entries = [makeEntry(T1, 1, 1), makeEntry(T2, 2, 2)]
    const game = completeGame(makeGame(POOL, T1, T2), 10, 5)

    const { advancementReady } = calculatePlayoffStandings(entries, [game])

    expect(advancementReady).toContain(T1)
    expect(advancementReady).toContain(T2)
  })

  it('does not mark teams ready when games remain unplayed', () => {
    const entries = [makeEntry(T1, 1, 1), makeEntry(T2, 2, 2)]
    const game = makeGame(POOL, T1, T2) // unplayed

    const { advancementReady } = calculatePlayoffStandings(entries, [game])

    expect(advancementReady).not.toContain(T1)
    expect(advancementReady).not.toContain(T2)
  })

  it('does not mark teams ready when a game is ongoing', () => {
    const entries = [makeEntry(T1, 1, 1), makeEntry(T2, 2, 2)]
    const game = { ...makeGame(POOL, T1, T2), state: 'ongoing' as const }

    const { advancementReady } = calculatePlayoffStandings(entries, [game])

    expect(advancementReady).not.toContain(T1)
    expect(advancementReady).not.toContain(T2)
  })
})
