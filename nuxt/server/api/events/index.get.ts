import { prisma } from '../../db/client'

export default defineEventHandler(async () => {
  return prisma.event.findMany({
    orderBy: { startDate: 'desc' },
    include: { divisions: { orderBy: { ordering: 'asc' } } },
  })
})
