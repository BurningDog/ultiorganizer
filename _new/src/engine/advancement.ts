import type { AdvancementRule, AdvancementResult, ResolvedMove, TeamStanding } from './types'
import type { PlayoffStanding } from './playoff'
import type { SwissTeamStanding } from './types'

type AnyStanding = TeamStanding | PlayoffStanding | SwissTeamStanding

// ─── Public API ──────────────────────────────────────────────────────────────

/**
 * Resolve advancement rules against current standings.
 *
 * Returns ok:true with the list of moves to execute, or ok:false with a reason:
 * - ties_unresolved: two teams share the same activeRank at a position
 *   required to advance to different destinations
 * - pool_not_full: not all slots in the source pool are filled
 */
export function resolveAdvancement(
  standings: AnyStanding[],
  rules: AdvancementRule[],
  poolTeamCount: number,
): AdvancementResult {
  if (standings.length < poolTeamCount) {
    return { ok: false, reason: 'pool_not_full' }
  }

  const moves: ResolvedMove[] = []

  for (const rule of rules) {
    const teamsAtPosition = standings.filter(s => s.activeRank === rule.fromPosition)

    if (teamsAtPosition.length === 0) continue

    if (teamsAtPosition.length > 1) {
      // Tie at a position that routes to a specific destination — block advancement
      return { ok: false, reason: 'ties_unresolved' }
    }

    moves.push({
      teamId: teamsAtPosition[0].teamId,
      fromPoolId: rule.fromPoolId,
      fromPosition: rule.fromPosition,
      toPoolId: rule.toPoolId,
      toPosition: rule.toPosition,
    })
  }

  return { ok: true, moves }
}

/**
 * Returns true when no two standings share the same activeRank.
 */
export function hasNoTies(standings: AnyStanding[]): boolean {
  const ranks = standings.map(s => s.activeRank)
  return new Set(ranks).size === ranks.length
}
