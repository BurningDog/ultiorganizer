import { prisma } from '../../../db/client'
import { z } from 'zod'
import { calculateRoundRobinStandings, calculatePlayoffStandings, calculateSwissStandings } from '../../../../src/engine'
import type { Game, PoolEntry } from '../../../../src/engine'

const body = z.object({
  homeScore: z.number().int().min(0),
  visitorScore: z.number().int().min(0),
})

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  const data = await readValidatedBody(event, body.parse)

  // Update the game score
  const game = await prisma.game.update({
    where: { id },
    data: {
      homeScore: data.homeScore,
      visitorScore: data.visitorScore,
      state: 'complete',
    },
    include: { pool: { include: { entries: true, games: true } } },
  })

  // Recalculate standings for the pool
  const entries: PoolEntry[] = game.pool.entries.map(e => ({
    teamId: e.teamId,
    seedRank: e.seedRank,
    activeRank: e.activeRank,
  }))

  const games: Game[] = game.pool.games.map(g => ({
    id: g.id,
    poolId: g.poolId,
    homeTeamId: g.homeTeamId,
    visitorTeamId: g.visitorTeamId,
    homeScore: g.homeScore,
    visitorScore: g.visitorScore,
    state: g.state as Game['state'],
    countsInStandings: g.countsInStandings,
  }))

  let updatedRanks: Array<{ teamId: string; activeRank: number }> = []

  if (game.pool.type === 'round_robin') {
    const standings = calculateRoundRobinStandings(entries, games)
    updatedRanks = standings.map(s => ({ teamId: s.teamId, activeRank: s.activeRank }))
  } else if (game.pool.type === 'playoff') {
    const { standings } = calculatePlayoffStandings(entries, games)
    updatedRanks = standings.map(s => ({ teamId: s.teamId, activeRank: s.activeRank }))
  } else if (game.pool.type === 'swiss_draw') {
    const standings = calculateSwissStandings(entries, games)
    updatedRanks = standings.map(s => ({ teamId: s.teamId, activeRank: s.activeRank }))
  }

  // Persist updated ranks
  await Promise.all(
    updatedRanks.map(({ teamId, activeRank }) =>
      prisma.poolEntry.updateMany({
        where: { poolId: game.poolId, teamId },
        data: { activeRank },
      }),
    ),
  )

  return { ok: true, game }
})
