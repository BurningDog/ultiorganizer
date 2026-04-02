import { prisma } from '../../../../db/client'

export default defineEventHandler(async (event) => {
  const regionId = getRouterParam(event, 'regionId')
  if (!regionId) throw createError({ statusCode: 400, message: 'Missing regionId' })

  await prisma.region.delete({ where: { id: regionId } })
  return { success: true }
})
