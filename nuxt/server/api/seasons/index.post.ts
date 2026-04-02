import { prisma } from '../../db/client'
import { z } from 'zod'

const body = z.object({
  name: z.string().min(1),
  startDate: z.string().datetime(),
  endDate: z.string().datetime(),
  isPublic: z.boolean().default(false),
})

export default defineEventHandler(async (event) => {
  const data = await readValidatedBody(event, body.parse)
  return prisma.season.create({ data: {
    name: data.name,
    startDate: new Date(data.startDate),
    endDate: new Date(data.endDate),
    isPublic: data.isPublic,
  }})
})
