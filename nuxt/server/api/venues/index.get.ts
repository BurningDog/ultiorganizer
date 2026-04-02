import { prisma } from '../../db/client'

export default defineEventHandler(async () => {
  return prisma.venue.findMany({
    orderBy: { name: 'asc' },
    select: { id: true, name: true, address: true, _count: { select: { fields: true } } },
  })
})
