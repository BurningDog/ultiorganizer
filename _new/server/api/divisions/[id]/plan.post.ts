import { z } from 'zod'
import { POOL_LETTERS } from '~/composables/useTournamentPlanner'
import { prisma } from '~/server/db/client'

const planPoolSchema = z.object({
  letter:            z.string(),
  phase:             z.enum(['initial', 'power', 'bracket']),
  type:              z.enum(['round_robin', 'playoff']),
  teamIds:           z.array(z.string()),
  size:              z.number().int().min(1),
  advancementCount:  z.number().int().min(0),
})

const bodySchema = z.object({
  phases: z.array(z.object({
    type:  z.enum(['initial', 'power', 'bracket']),
    label: z.string(),
    pools: z.array(planPoolSchema),
  })),
})

export default defineEventHandler(async (event) => {
  const divisionId = getRouterParam(event, 'id')
  if (!divisionId) throw createError({ statusCode: 400, message: 'Missing division id' })

  const { phases } = await readValidatedBody(event, bodySchema.parse)

  // Verify division exists
  const division = await prisma.division.findUnique({ where: { id: divisionId } })
  if (!division) throw createError({ statusCode: 404, message: 'Division not found' })

  return prisma.$transaction(async (tx) => {
    // ── Delete existing pools for this division ─────────────────────────────
    await tx.pool.deleteMany({ where: { divisionId } })

    // ── Create all pools ────────────────────────────────────────────────────
    const allPools = phases.flatMap(ph => ph.pools)
    const poolRecords: Record<string, string> = {} // letter → db id

    for (let ordering = 0; ordering < allPools.length; ordering++) {
      const p = allPools[ordering]!
      const isContinuingPool = p.phase === 'power'
      const isPlacementPool  = p.phase === 'bracket'
      const name = p.phase === 'power'    ? `Power Pool ${p.letter}`
                 : p.phase === 'bracket'  ? 'Playoffs'
                 :                          `Pool ${p.letter}`

      const created = await tx.pool.create({
        data: {
          divisionId,
          name,
          type:                    p.type === 'playoff' ? 'playoff' : 'round_robin',
          ordering,
          isVisible:               true,
          isContinuingPool,
          isPlacementPool,
          triggerMovesWhenComplete: p.advancementCount > 0,
        },
      })
      poolRecords[p.letter] = created.id
    }

    // ── Seed teams into initial (and power) pools ───────────────────────────
    for (const phase of phases) {
      if (phase.type === 'bracket') continue
      for (const pool of phase.pools) {
        const poolId = poolRecords[pool.letter]
        if (!poolId) continue
        for (let rank = 0; rank < pool.teamIds.length; rank++) {
          await tx.poolEntry.create({
            data: {
              poolId,
              teamId:     pool.teamIds[rank]!,
              seedRank:   rank + 1,
              activeRank: rank + 1,
            },
          })
        }
      }
    }

    // ── Build advancement rules ─────────────────────────────────────────────
    // For each phase with advancementCount > 0, route teams to the next phase.
    // Seeding into next phase follows cross-pool snake order:
    //   rank-1 teams seeded first (A1, B1, C1…), then rank-2 (A2, B2…), etc.
    for (let phaseIdx = 0; phaseIdx < phases.length - 1; phaseIdx++) {
      const fromPhase = phases[phaseIdx]!
      const toPhase   = phases[phaseIdx + 1]!

      const toPools = toPhase.pools
      let toSeedCounter = 1

      // Assign seeds in rank-first order across pools
      const maxAdv = Math.max(...fromPhase.pools.map(p => p.advancementCount))

      for (let rank = 1; rank <= maxAdv; rank++) {
        for (const fromPool of fromPhase.pools) {
          if (rank > fromPool.advancementCount) continue

          // Determine which destination pool this seed goes to
          // Distribute seeds evenly across destination pools
          const toPoolIndex = (toSeedCounter - 1) % toPools.length
          const toPool = toPools[toPoolIndex]
          if (!toPool) continue

          const fromPoolId = poolRecords[fromPool.letter]
          const toPoolId   = poolRecords[toPool.letter]
          if (!fromPoolId || !toPoolId) continue

          const toPosition = Math.floor((toSeedCounter - 1) / toPools.length) + 1
          const letterIdx  = POOL_LETTERS.indexOf(fromPool.letter)
          const poolNum    = letterIdx >= 0 ? letterIdx + 1 : 0

          await tx.advancementRule.create({
            data: {
              fromPoolId,
              fromPosition:    rank,
              toPoolId,
              toPosition,
              placeholderName: `${fromPool.letter}${rank}`,
            },
          })

          toSeedCounter++
          void poolNum // suppress unused warning
        }
      }
    }

    // Return created pool ids for reference
    return { poolIds: poolRecords }
  })
})
