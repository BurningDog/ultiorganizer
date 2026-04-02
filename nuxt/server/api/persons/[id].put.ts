import { z } from 'zod'
import { prisma } from '../../db/client'

const body = z.object({
  firstName:   z.string().min(1),
  lastName:    z.string().min(1),
  email:       z.string().email().nullable().optional(),
  dateOfBirth: z.string().date().nullable().optional(),
})

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, message: 'Missing id' })

  const data = await readValidatedBody(event, body.parse)
  return prisma.person.update({ where: { id }, data: {
    firstName:   data.firstName,
    lastName:    data.lastName,
    email:       data.email       ?? null,
    dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth) : null,
  }})
})
