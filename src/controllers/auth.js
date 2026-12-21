import { validate } from '#validators/validate.js'
import { registerSchema, loginSchema } from '#validators/auth.js'
import * as User from '#models/user.js'
import * as authService from '#services/auth.js'
import { NotFoundError } from '#errors.js'
import { toUserDto } from '#dtos/user.js'

export async function register(req, res) {
  const data = validate(registerSchema, req.body)

  const existing = await User.findByEmail(data.email)
  if (existing) {
    return res.status(409).json({ error: 'Email déjà utilisé' })
  }

  const user = await authService.register(data)

  res.status(201).json(toUserDto(user))
}

export async function login(req, res) {
  const data = validate(loginSchema, req.body)

  const token = await authService.login(data)
  if (!token) {
    return res.status(401).json({ error: 'Email ou mot de passe incorrect' })
  }

  res.json({ token })
}

export async function getMe(req, res) {
  const user = await User.findById(req.user.id)
  if (!user) {
    throw new NotFoundError('Utilisateur')
  }
  res.json(toUserDto(user))
}
