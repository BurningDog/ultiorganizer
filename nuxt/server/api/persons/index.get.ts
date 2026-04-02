import { prisma } from '../../db/client'

export default defineEventHandler(async () => {
  return prisma.person.findMany({
    orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
    select: { id: true, firstName: true, lastName: true, email: true, dateOfBirth: true },
  })
})
