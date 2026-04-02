import { prisma } from '../../db/client'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, message: 'Missing id' })

  const result = await prisma.event.findUnique({
    where: { id },
    include: {
      divisions: {
        orderBy: { ordering: 'asc' },
        include: {
          teamEntries: {
            include: { team: true },
            orderBy: { createdAt: 'asc' },
          },
        },
      },
    },
  })

  if (!result) throw createError({ statusCode: 404, message: 'Event not found' })
  return result
})
