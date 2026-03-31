import { z } from 'zod'
import { prisma } from '~/server/db/client'

const body = z.object({
  seed: z.string().nullable(),
})

export default defineEventHandler(async (event) => {
  const divisionId = getRouterParam(event, 'id')
  const teamId     = getRouterParam(event, 'teamId')
  if (!divisionId || !teamId) throw createError({ statusCode: 400, message: 'Missing id' })

  const { seed } = await readValidatedBody(event, body.parse)

  return prisma.divisionEntry.update({
    where: { divisionId_teamId: { divisionId, teamId } },
    data:  { seed },
  })
})
