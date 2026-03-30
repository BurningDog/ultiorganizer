import { z } from 'zod'
import { prisma } from '../../db/client'

const body = z.object({
  name:         z.string().min(1),
  abbreviation: z.string().min(1),
  type:         z.enum(['club', 'national']),
})

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, message: 'Missing id' })

  const data = await readValidatedBody(event, body.parse)
  return prisma.team.update({ where: { id }, data })
})
