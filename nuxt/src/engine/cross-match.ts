import type { Game, PoolEntry } from './types'
import { calculatePlayoffStandings, type PlayoffStanding } from './playoff'

// ─── Public API ──────────────────────────────────────────────────────────────

/**
 * Calculate standings for a cross-match pool.
 *
 * Identical pairing logic to playoff, but no team is eliminated.
 * Teams remain in the pool; advancement is triggered when games are complete.
 */
export function calculateCrossMatchStandings(
  entries: PoolEntry[],
  games: Game[],
): PlayoffStanding[] {
  const { standings } = calculatePlayoffStandings(entries, games)
  return standings
}

/**
 * Returns teamIds whose games are all complete and can advance.
 */
export function crossMatchAdvancementReady(
  entries: PoolEntry[],
  games: Game[],
): string[] {
  const { advancementReady } = calculatePlayoffStandings(entries, games)
  return advancementReady
}
