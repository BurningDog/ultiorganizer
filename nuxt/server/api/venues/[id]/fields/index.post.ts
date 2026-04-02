import { z } from 'zod'
import { prisma } from '../../../../db/client'

const body = z.object({ name: z.string().min(1) })

export default defineEventHandler(async (event) => {
  const venueId = getRouterParam(event, 'id')
  if (!venueId) throw createError({ statusCode: 400, message: 'Missing venue id' })

  const { name } = await readValidatedBody(event, body.parse)
  return prisma.field.create({ data: { venueId, name } })
})
