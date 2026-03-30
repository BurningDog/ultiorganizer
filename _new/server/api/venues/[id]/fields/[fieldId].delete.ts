import { prisma } from '../../../../db/client'

export default defineEventHandler(async (event) => {
  const fieldId = getRouterParam(event, 'fieldId')
  if (!fieldId) throw createError({ statusCode: 400, message: 'Missing field id' })

  await prisma.field.delete({ where: { id: fieldId } })
  return { success: true }
})
