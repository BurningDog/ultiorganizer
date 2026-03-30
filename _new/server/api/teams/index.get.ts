import { prisma } from '../../db/client'

export default defineEventHandler(async () => {
  return prisma.team.findMany({
    where: { isBye: false },
    orderBy: [{ club: { name: 'asc' } }, { name: 'asc' }],
    include: { club: { select: { id: true, name: true } } },
  })
})
