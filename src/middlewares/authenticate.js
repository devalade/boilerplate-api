import jwt from 'jsonwebtoken'
import { UnauthorizedError } from '#errors.js'

const SECRET = process.env.JWT_SECRET

export function authenticate(req, res, next) {
  const header = req.headers.authorization ?? ''
  const token = header.replace('Bearer ', '')
  try {
    req.user = jwt.verify(token, SECRET)
  } catch {
    throw new UnauthorizedError('Jeton invalide')
  }
  next()
}
