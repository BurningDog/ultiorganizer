import { z } from 'zod'
import { prisma } from '../../db/client'
import { DIVISION_NAMES, divisionOrdering } from '../../utils/divisions'

const body = z.object({
  name:      z.string().min(1),
  type:      z.enum(['league', 'regionals', 'nationals', 'club_worlds', 'worlds', 'friendly']),
  startDate: z.string().datetime(),
  endDate:   z.string().datetime(),
  isPublic:  z.boolean(),
  divisions: z.array(z.string()).default([]),
})

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, message: 'Missing id' })

  const data = await readValidatedBody(event, body.parse)

  return prisma.event.update({
    where: { id },
    data: {
      name:      data.name,
      type:      data.type,
      startDate: new Date(data.startDate),
      endDate:   new Date(data.endDate),
      isPublic:  data.isPublic,
      divisions: {
        deleteMany: {},
        create: data.divisions.map((type) => ({
          name:     DIVISION_NAMES[type] ?? type,
          type:     type as never,
          ordering: divisionOrdering(type),
        })),
      },
    },
    include: { divisions: { orderBy: { ordering: 'asc' } } },
  })
})
