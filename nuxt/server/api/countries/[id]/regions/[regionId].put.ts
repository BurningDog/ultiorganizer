import { z } from 'zod'
import { prisma } from '../../../../db/client'

const body = z.object({ name: z.string().min(1) })

export default defineEventHandler(async (event) => {
  const regionId = getRouterParam(event, 'regionId')
  if (!regionId) throw createError({ statusCode: 400, message: 'Missing regionId' })

  const data = await readValidatedBody(event, body.parse)
  return prisma.region.update({ where: { id: regionId }, data: { name: data.name } })
})
