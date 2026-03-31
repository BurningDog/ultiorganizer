import { prisma } from '../../db/client'

export default defineEventHandler(async () => {
  return prisma.club.findMany({
    orderBy: { name: 'asc' },
    include: {
      region:        { select: { id: true, name: true, country: { select: { id: true, name: true } } } },
      venue:         { select: { id: true, name: true } },
      captain:       { select: { id: true, firstName: true, lastName: true } },
      contactPerson: { select: { id: true, firstName: true, lastName: true } },
      _count:        { select: { teams: true } },
    },
  })
})
