import { z } from 'zod'
import { prisma } from '../../db/client'

const body = z.object({
  name:    z.string().min(1),
  address: z.string().nullable().optional(),
})

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, message: 'Missing id' })

  const data = await readValidatedBody(event, body.parse)
  return prisma.venue.update({ where: { id }, data: { name: data.name, address: data.address ?? null } })
})
