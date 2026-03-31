import { prisma } from '../../db/client'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, message: 'Missing id' })

  await prisma.country.delete({ where: { id } })
  return { success: true }
})
