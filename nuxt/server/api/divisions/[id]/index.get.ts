import { prisma } from '../../../db/client'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, message: 'Missing division id' })

  const division = await prisma.division.findUnique({
    where: { id },
    include: {
      teamEntries: {
        include: { team: true },
        orderBy: { createdAt: 'asc' },
      },
    },
  })

  if (!division) throw createError({ statusCode: 404, message: 'Division not found' })

  return division
})
