import { prisma } from '../../../../db/client'

export default defineEventHandler(async (event) => {
  const divisionId = getRouterParam(event, 'id')
  const teamId     = getRouterParam(event, 'teamId')
  if (!divisionId || !teamId) throw createError({ statusCode: 400, message: 'Missing id' })

  await prisma.divisionEntry.deleteMany({ where: { divisionId, teamId } })
  return { success: true }
})
