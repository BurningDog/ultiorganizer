import { z } from 'zod'
import { prisma } from '../../db/client'

const body = z.object({
  name:         z.string().min(1),
  abbreviation: z.string().min(1),
  type:         z.enum(['club', 'national']).default('club'),
})

export default defineEventHandler(async (event) => {
  const data = await readValidatedBody(event, body.parse)
  return prisma.team.create({ data })
})
