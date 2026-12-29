import { randomUUID } from 'node:crypto'
import argon2 from 'argon2'
import * as User from '#models/user.model.js'
import * as RefreshToken from '#models/refresh-token.model.js'
import { UnauthorizedError } from '#errors.js'
import { generateRefreshToken, hashToken, signAccessToken } from '#utils/tokens.js'

/**
 * Le cycle d'une session
 *
 *   login     Vérifie le mot de passe et ouvre une session : un jeton d'accès
 *             et un jeton de rafraîchissement.
 *   refresh   Échange le jeton de rafraîchissement contre deux nouveaux jetons.
 *             Chaque jeton de rafraîchissement ne sert qu'une fois.
 *   logout    Supprime la session. Le jeton d'accès déjà envoyé reste valable
 *             jusqu'à son expiration, 30 minutes au maximum.
 *
 * Si un jeton de rafraîchissement déjà utilisé revient, il a peut-être été volé :
 * toute la session est supprimée et l'utilisateur doit se reconnecter.
 *
 * Quand l'email est inconnu, login vérifie quand même un faux mot de passe. La
 * réponse prend le même temps et ne révèle pas si le compte existe.
 */

const fakeHash = await argon2.hash(randomUUID())

export async function register({ email, name, password }) {
  const passwordHash = await argon2.hash(password)
  return User.create({ email, name, passwordHash })
}

export async function login({ email, password }) {
  const user = await User.findByEmail(email)
  const valid = await argon2.verify(user?.passwordHash ?? fakeHash, password)
  if (!user || !valid) {
    throw new UnauthorizedError('Email ou mot de passe incorrect')
  }

  await RefreshToken.removeExpired(user.id)

  const { token, tokenHash, expiresAt } = generateRefreshToken()
  await RefreshToken.create({
    tokenHash,
    expiresAt,
    sessionId: randomUUID(),
    userId: user.id
  })
  return { token: signAccessToken(user.id), refreshToken: token }
}

export async function refresh(refreshToken) {
  const current = await RefreshToken.findByHash(hashToken(refreshToken))
  if (!current || current.expiresAt <= new Date()) {
    throw new UnauthorizedError('Session expirée')
  }

  const { userId, sessionId } = current
  const { token, tokenHash, expiresAt } = generateRefreshToken()
  const rotated = await RefreshToken.rotate(current.id, {
    tokenHash,
    expiresAt,
    sessionId,
    userId
  })
  if (!rotated) {
    await RefreshToken.removeSession(sessionId)
    throw new UnauthorizedError('Session expirée')
  }
  return { token: signAccessToken(userId), refreshToken: token }
}

export async function logout(refreshToken) {
  const current = await RefreshToken.findByHash(hashToken(refreshToken))
  if (current) {
    await RefreshToken.removeSession(current.sessionId)
  }
}
