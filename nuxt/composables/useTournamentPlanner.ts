// Pool letter sequence — skip I (looks like 1) and O (looks like 0)
export const POOL_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'.split('')

export type PoolPhase = 'initial' | 'power' | 'bracket'

export interface PlanTeam {
  id:   string
  name: string
  seed: string | null
}

export interface PlanPool {
  letter: string
  phase: PoolPhase
  type: 'round_robin' | 'playoff'
  teamIds: string[]        // assigned team IDs (empty for power/bracket until committed)
  size: number             // target team count
  advancementCount: number // top N advance to next phase (0 = last phase)
}

export interface PlanPhase {
  type: PoolPhase
  label: string
  pools: PlanPool[]
}

export interface TournamentStructure {
  id: string
  label: string
  description: string
  phases: PlanPhase[]
  stats: {
    gamesPerTeam: { min: number; max: number }
    totalGames: number
    numberOfPhases: number
  }
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function distributeTeams(n: number, k: number): number[] {
  const base = Math.floor(n / k)
  const extra = n % k
  return Array.from({ length: k }, (_, i) => base + (i < extra ? 1 : 0))
}

// Standard snake seeding: 1→A, 2→B, 3→C, 4→C, 5→B, 6→A, 7→A, 8→B…
export function snakeSeed(teamIds: string[], numPools: number): string[][] {
  const pools: string[][] = Array.from({ length: numPools }, () => [])
  for (let i = 0; i < teamIds.length; i++) {
    const round = Math.floor(i / numPools)
    const pos = i % numPools
    const poolIdx = round % 2 === 0 ? pos : numPools - 1 - pos
    pools[poolIdx].push(teamIds[i])
  }
  return pools
}

function rrGames(size: number): number {
  return (size * (size - 1)) / 2
}

function bracketRounds(size: number): number {
  return Math.ceil(Math.log2(Math.max(size, 2)))
}

// ── Structure generators ──────────────────────────────────────────────────────

function makeStructure(
  id: string,
  label: string,
  description: string,
  phases: PlanPhase[],
  poolGameCounts: number[], // games per team in each pool phase
  bracketSize: number,
): TournamentStructure {
  const poolMin = Math.min(...poolGameCounts)
  const poolMax = Math.max(...poolGameCounts)
  const bRounds = bracketSize > 0 ? bracketRounds(bracketSize) : 0

  return {
    id,
    label,
    description,
    phases,
    stats: {
      gamesPerTeam: {
        min: poolMin + (bracketSize > 0 ? 1 : 0),
        max: poolMax + bRounds,
      },
      totalGames: phases
        .flatMap(p => p.pools)
        .filter(p => p.type === 'round_robin')
        .reduce((sum, p) => sum + rrGames(p.size), 0),
      numberOfPhases: phases.length,
    },
  }
}

export function generateStructures(teams: PlanTeam[]): TournamentStructure[] {
  const n = teams.length
  const teamIds = teams.map(t => t.id)
  if (n < 2) return []

  const structures: TournamentStructure[] = []
  const seen = new Set<string>()

  function add(s: TournamentStructure) {
    if (!seen.has(s.id)) { seen.add(s.id); structures.push(s) }
  }

  // ── 1. Single round-robin (no playoffs) ────────────────────────────────────
  if (n >= 3 && n <= 10) {
    add(makeStructure(
      'rr',
      `1 pool of ${n} — round robin`,
      `All ${n} teams play each other. Final standings determine placement.`,
      [{
        type: 'initial',
        label: 'Pool Play',
        pools: [{ letter: 'A', phase: 'initial', type: 'round_robin', teamIds, size: n, advancementCount: 0 }],
      }],
      [n - 1],
      0,
    ))
  }

  // ── 2. Multiple initial pools ──────────────────────────────────────────────
  const maxInitialPools = Math.min(Math.floor(n / 3), 8)

  for (let numPools = (n <= 10 ? 1 : 2); numPools <= maxInitialPools; numPools++) {
    const sizes = numPools === 1 ? [n] : distributeTeams(n, numPools)
    if (!sizes.every(s => s >= 3)) continue

    const teamGroups = snakeSeed(teamIds, numPools)
    const poolGamesPerTeam = sizes.map(s => s - 1)

    // Build initial pool objects
    const initPools: PlanPool[] = sizes.map((size, i) => ({
      letter: POOL_LETTERS[i],
      phase: 'initial',
      type: 'round_robin',
      teamIds: teamGroups[i] ?? [],
      size,
      advancementCount: 0, // filled below
    }))

    // For each advancement count from each pool
    const maxAdv = Math.min(...sizes) - 1
    for (let advPerPool = 1; advPerPool <= Math.min(maxAdv, 4); advPerPool++) {
      const totalAdvancing = advPerPool * numPools
      if (totalAdvancing < 2 || totalAdvancing > n) continue
      if (numPools === 1 && advPerPool >= n) continue

      const poolsLabel = sizes.every(s => s === sizes[0])
        ? `${numPools} pool${numPools > 1 ? 's' : ''} of ${sizes[0]}`
        : `pools of ${sizes.join('+')}`

      const bracketLabel = totalAdvancing === 2 ? 'final'
        : totalAdvancing <= 4 ? 'semi-finals'
        : totalAdvancing <= 8 ? 'quarter-finals'
        : `bracket of ${totalAdvancing}`

      const initPoolsWithAdv = initPools.map(p => ({ ...p, advancementCount: advPerPool }))

      // ── 2a. Direct to bracket ───────────────────────────────────────────────
      if (numPools > 1 || advPerPool < n) {
        const bracketPool: PlanPool = {
          letter: POOL_LETTERS[numPools],
          phase: 'bracket',
          type: 'playoff',
          teamIds: [],
          size: totalAdvancing,
          advancementCount: 0,
        }

        add(makeStructure(
          `${numPools}p-a${advPerPool}`,
          `${poolsLabel} → ${bracketLabel}`,
          `Top ${advPerPool} from each pool advance directly to ${bracketLabel}.`,
          [
            { type: 'initial', label: 'Pool Play', pools: initPoolsWithAdv },
            { type: 'bracket', label: 'Playoffs', pools: [bracketPool] },
          ],
          poolGamesPerTeam,
          totalAdvancing,
        ))
      }

      // ── 2b. Via power pools → bracket ──────────────────────────────────────
      if (numPools >= 2 && totalAdvancing >= 6) {
        // How many power pools? Aim for ~4-6 teams per power pool
        for (const targetPowerPoolSize of [4, 5, 6]) {
          const numPowerPools = Math.round(totalAdvancing / targetPowerPoolSize)
          if (numPowerPools < 2) continue
          const powerSizes = distributeTeams(totalAdvancing, numPowerPools)
          if (!powerSizes.every(s => s >= 3)) continue

          const powerAdvPerPool = Math.max(1, Math.floor(powerSizes[0] / 2))
          const totalBracket = powerAdvPerPool * numPowerPools
          if (totalBracket < 2 || totalBracket > totalAdvancing) continue

          const bracketLabel2 = totalBracket === 2 ? 'final'
            : totalBracket <= 4 ? 'semi-finals'
            : totalBracket <= 8 ? 'quarter-finals'
            : `bracket of ${totalBracket}`

          const powerLetterOffset = numPools
          const powerPools: PlanPool[] = powerSizes.map((size, i) => ({
            letter: POOL_LETTERS[powerLetterOffset + i],
            phase: 'power',
            type: 'round_robin',
            teamIds: [],
            size,
            advancementCount: powerAdvPerPool,
          }))

          const bracketPool2: PlanPool = {
            letter: POOL_LETTERS[powerLetterOffset + numPowerPools],
            phase: 'bracket',
            type: 'playoff',
            teamIds: [],
            size: totalBracket,
            advancementCount: 0,
          }

          const powerLabel = powerSizes.every(s => s === powerSizes[0])
            ? `${numPowerPools} power pools of ${powerSizes[0]}`
            : `power pools of ${powerSizes.join('+')}`

          add(makeStructure(
            `${numPools}p-a${advPerPool}-pp${numPowerPools}s${targetPowerPoolSize}`,
            `${poolsLabel} → ${powerLabel} → ${bracketLabel2}`,
            `Top ${advPerPool} from each pool advance to power pools. Top ${powerAdvPerPool} from each power pool advance to ${bracketLabel2}.`,
            [
              { type: 'initial', label: 'Pool Play', pools: initPoolsWithAdv },
              { type: 'power', label: 'Power Pool Play', pools: powerPools.map(p => ({ ...p, advancementCount: powerAdvPerPool })) },
              { type: 'bracket', label: 'Playoffs', pools: [bracketPool2] },
            ],
            [...poolGamesPerTeam, ...powerSizes.map(s => s - 1)],
            totalBracket,
          ))
        }
      }
    }
  }

  function numInitialPools(s: TournamentStructure): number {
    return s.phases.find(p => p.type === 'initial')?.pools.length ?? 1
  }

  return structures.sort((a, b) =>
    numInitialPools(a) - numInitialPools(b) ||
    a.stats.numberOfPhases - b.stats.numberOfPhases ||
    a.stats.gamesPerTeam.max - b.stats.gamesPerTeam.max
  )
}

// ── Apply a structure to a team list (returns a deep copy with teams assigned) ─

export function applyTeamsToStructure(
  structure: TournamentStructure,
  teams: PlanTeam[],
): TournamentStructure {
  const teamIds = teams.map(t => t.id)
  const initPhase = structure.phases.find(p => p.type === 'initial')
  if (!initPhase) return structure

  const numPools = initPhase.pools.length
  const groups = snakeSeed(teamIds, numPools)

  return {
    ...structure,
    phases: structure.phases.map(phase => ({
      ...phase,
      pools: phase.pools.map((pool, i) => ({
        ...pool,
        teamIds: phase.type === 'initial' ? (groups[i] ?? []) : [],
      })),
    })),
  }
}
