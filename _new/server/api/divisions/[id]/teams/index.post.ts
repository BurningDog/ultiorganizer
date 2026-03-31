import { z } from 'zod'
import { prisma } from '../../../../db/client'

const body = z.object({
  teamId: z.string().min(1),
  seed:   z.string().nullable().optional(),
})

export default defineEventHandler(async (event) => {
  const divisionId = getRouterParam(event, 'id')
  if (!divisionId) throw createError({ statusCode: 400, message: 'Missing division id' })

  const { teamId, seed } = await readValidatedBody(event, body.parse)

  return prisma.divisionEntry.create({
    data: { divisionId, teamId, seed: seed ?? null },
    include: { team: true },
  })
})
