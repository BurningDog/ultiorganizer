import { prisma } from '../../db/client'

export default defineEventHandler(async () => {
  return prisma.region.findMany({
    orderBy: [{ country: { name: 'asc' } }, { name: 'asc' }],
    include: { country: { select: { id: true, name: true } } },
  })
})
