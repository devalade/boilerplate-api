import { prisma } from '#prisma.js'

export function findByHash(tokenHash) {
  return prisma.refreshToken.findUnique({
    where: { tokenHash }
  })
}

export function create(data) {
  return prisma.refreshToken.create({ data })
}

/**
 * Marque l'ancien jeton comme utilisé et crée le suivant, dans une transaction.
 * Renvoie false si l'ancien jeton a déjà servi : sur deux requêtes simultanées,
 * une seule réussit.
 */
export function rotate(id, data) {
  return prisma.$transaction(async (tx) => {
    const { count } = await tx.refreshToken.updateMany({
      where: { id, usedAt: null },
      data: { usedAt: new Date() }
    })
    if (count === 0) {
      return false
    }
    await tx.refreshToken.create({ data })
    return true
  })
}

export function removeSession(sessionId) {
  return prisma.refreshToken.deleteMany({
    where: { sessionId }
  })
}

export function removeExpired(userId) {
  return prisma.refreshToken.deleteMany({
    where: { userId, expiresAt: { lte: new Date() } }
  })
}
