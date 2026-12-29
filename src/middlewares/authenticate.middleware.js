import { UnauthorizedError } from '#errors.js'
import { verifyAccessToken } from '#utils/tokens.js'

export function authenticate(req, res, next) {
  const header = req.headers.authorization ?? ''
  const token = header.replace('Bearer ', '')
  try {
    req.user = verifyAccessToken(token)
  } catch {
    throw new UnauthorizedError('Jeton invalide')
  }
  next()
}
