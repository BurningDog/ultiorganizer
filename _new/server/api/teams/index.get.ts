import { prisma } from '../../db/client'

export default defineEventHandler(async () => {
  return prisma.team.findMany({
    where: { isBye: false },
    orderBy: { name: 'asc' },
  })
})
