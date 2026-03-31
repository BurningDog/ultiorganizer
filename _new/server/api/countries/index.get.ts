import { prisma } from '../../db/client'

export default defineEventHandler(async () => {
  return prisma.country.findMany({
    orderBy: { name: 'asc' },
    include: {
      regions: {
        orderBy: { name: 'asc' },
        include: { _count: { select: { clubs: true } } },
      },
    },
  })
})
