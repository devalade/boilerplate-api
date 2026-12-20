import jwt from 'jsonwebtoken'

const SECRET = process.env.JWT_SECRET

export function authenticate(req, res, next) {
  const header = req.headers.authorization ?? ''
  const token = header.replace('Bearer ', '')
  try {
    req.user = jwt.verify(token, SECRET)
    next()
  } catch {
    res.status(401)
      .json({ error: 'Jeton invalide' })
  }
}
