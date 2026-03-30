import { z } from 'zod'
import { prisma } from '../../db/client'
import { DIVISION_ORDER } from '../../utils/divisions'

const body = z.object({
  name:         z.string().min(1),
  abbreviation: z.string().min(1),
  type:         z.enum(['club', 'national']).default('club'),
  divisionType: z.enum(DIVISION_ORDER).nullable().optional(),
  clubId:       z.string().nullable().optional(),
})

export default defineEventHandler(async (event) => {
  const data = await readValidatedBody(event, body.parse)
  return prisma.team.create({ data: {
    name:         data.name,
    abbreviation: data.abbreviation,
    type:         data.type,
    divisionType: data.divisionType ?? null,
    clubId:       data.clubId       ?? null,
  }})
})
