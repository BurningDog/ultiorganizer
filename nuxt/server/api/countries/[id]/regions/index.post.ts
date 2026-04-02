import { z } from 'zod'
import { prisma } from '../../../../db/client'

const body = z.object({ name: z.string().min(1) })

export default defineEventHandler(async (event) => {
  const countryId = getRouterParam(event, 'id')
  if (!countryId) throw createError({ statusCode: 400, message: 'Missing id' })

  const data = await readValidatedBody(event, body.parse)
  return prisma.region.create({ data: { countryId, name: data.name } })
})
