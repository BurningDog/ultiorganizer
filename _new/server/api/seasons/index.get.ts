import { prisma } from '../../db/client'

export default defineEventHandler(async () => {
  return prisma.season.findMany({
    orderBy: { startDate: 'desc' },
  })
})
