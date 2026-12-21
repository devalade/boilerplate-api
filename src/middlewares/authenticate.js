import jwt from 'jsonwebtoken'
import { UnauthorizedError } from '#errors.js'
import { env } from '#env.js'

export function authenticate(req, res, next) {
  const header = req.headers.authorization ?? ''
  const token = header.replace('Bearer ', '')
  try {
    req.user = jwt.verify(token, env.JWT_SECRET)
  } catch {
    throw new UnauthorizedError('Jeton invalide')
  }
  next()
}
