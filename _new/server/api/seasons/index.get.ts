import { prisma } from '../../db/client'

export default defineEventHandler(async () => {
  return prisma.season.findMany({
    where: { isPublic: true },
    orderBy: { startDate: 'desc' },
    include: { divisions: { orderBy: { ordering: 'asc' } } },
  })
})
