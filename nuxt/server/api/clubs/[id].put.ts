import { z } from 'zod'
import { prisma } from '../../db/client'

const body = z.object({
  name:            z.string().min(1),
  regionId:        z.string().nullable().optional(),
  venueId:         z.string().nullable().optional(),
  captainId:       z.string().nullable().optional(),
  contactPersonId: z.string().nullable().optional(),
  website:         z.string().nullable().optional(),
  instagram:       z.string().nullable().optional(),
  socialMedia:     z.string().nullable().optional(),
})

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, message: 'Missing id' })

  const data = await readValidatedBody(event, body.parse)
  return prisma.club.update({ where: { id }, data: {
    name:            data.name,
    regionId:        data.regionId        ?? null,
    venueId:         data.venueId         ?? null,
    captainId:       data.captainId       ?? null,
    contactPersonId: data.contactPersonId ?? null,
    website:         data.website         ?? null,
    instagram:       data.instagram       ?? null,
    socialMedia:     data.socialMedia     ?? null,
  }})
})
