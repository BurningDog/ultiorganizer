import { prisma } from '../../db/client'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, message: 'Missing id' })

  const venue = await prisma.venue.findUnique({
    where: { id },
    include: { fields: { orderBy: { name: 'asc' } } },
  })

  if (!venue) throw createError({ statusCode: 404, message: 'Venue not found' })
  return venue
})
