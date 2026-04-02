import { describe, it, expect } from 'vitest'
import { resolveAdvancement } from '../../../src/engine/advancement'
import type { AdvancementRule, TeamStanding } from '../../../src/engine/types'

function makeStanding(teamId: string, activeRank: number): TeamStanding {
  return {
    teamId, seedRank: activeRank, activeRank,
    gamesPlayed: 3, wins: 0, draws: 0, losses: 3,
    goalsFor: 0, goalsAgainst: 0, points: 0,
  }
}

const FROM = 'pool-from'
const TO_A = 'pool-to-a'
const TO_B = 'pool-to-b'

describe('Advancement — tie blocking', () => {
  it('blocks when tied teams route to different destination pools', () => {
    const rules: AdvancementRule[] = [
      { fromPoolId: FROM, fromPosition: 1, toPoolId: TO_A, toPosition: 1, placeholderName: '1st' },
      { fromPoolId: FROM, fromPosition: 2, toPoolId: TO_B, toPosition: 1, placeholderName: '2nd' },
    ]
    // T1 and T2 both at rank 1 — cannot determine who goes to TO_A vs TO_B
    const standings = [makeStanding('T1', 1), makeStanding('T2', 1)]
    const result = resolveAdvancement(standings, rules, 2)

    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.reason).toBe('ties_unresolved')
  })

  it('allows advancement when all tied teams route to the same destination', () => {
    // Both positions 1 and 2 go to the same pool — a tie does not matter for routing
    const rules: AdvancementRule[] = [
      { fromPoolId: FROM, fromPosition: 1, toPoolId: TO_A, toPosition: 1, placeholderName: '1st' },
      { fromPoolId: FROM, fromPosition: 2, toPoolId: TO_A, toPosition: 2, placeholderName: '2nd' },
    ]
    const standings = [makeStanding('T1', 1), makeStanding('T2', 2)]
    const result = resolveAdvancement(standings, rules, 2)

    expect(result.ok).toBe(true)
  })

  it('resolves correctly once tie is broken (different ranks)', () => {
    const rules: AdvancementRule[] = [
      { fromPoolId: FROM, fromPosition: 1, toPoolId: TO_A, toPosition: 1, placeholderName: '1st' },
      { fromPoolId: FROM, fromPosition: 2, toPoolId: TO_B, toPosition: 1, placeholderName: '2nd' },
    ]
    const standings = [makeStanding('T1', 1), makeStanding('T2', 2)]
    const result = resolveAdvancement(standings, rules, 2)

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.moves.find(m => m.teamId === 'T1')!.toPoolId).toBe(TO_A)
    expect(result.moves.find(m => m.teamId === 'T2')!.toPoolId).toBe(TO_B)
  })
})
