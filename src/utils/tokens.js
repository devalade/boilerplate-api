import { createHash, randomBytes } from 'node:crypto'
import jwt from 'jsonwebtoken'
import { env } from '#env.js'

/**
 * Les deux jetons de l'authentification
 *
 * Le jeton d'accès est un JWT valable 30 minutes, envoyé à chaque requête.
 * Le jeton de rafraîchissement est un texte aléatoire valable 7 jours, qui sert
 * seulement à obtenir de nouveaux jetons. La base ne garde que son empreinte
 * SHA-256 : une fuite de la base ne donne aucun jeton utilisable.
 */

const REFRESH_TOKEN_MS = 7 * 24 * 60 * 60 * 1000

export function signAccessToken(userId) {
  return jwt.sign({ id: userId }, env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: '30min'
  })
}

export function verifyAccessToken(token) {
  return jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] })
}

export function hashToken(token) {
  return createHash('sha256').update(token).digest('hex')
}

export function generateRefreshToken() {
  const token = randomBytes(32).toString('base64url')
  return {
    token,
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + REFRESH_TOKEN_MS)
  }
}
