import { z } from 'zod'
import { registerSchema, loginSchema } from '../validators/auth.js'
import * as User from '../models/user.js'
import * as authService from '../services/auth.js'
import { NotFoundError } from '../errors.js'
import { toUserDto } from '../dtos/user.js'

export async function register(req, res) {
  const result = registerSchema.safeParse(req.body)
  if (!result.success) {
    return res.status(400).json({ errors: z.flattenError(result.error).fieldErrors })
  }

  const existing = await User.findByEmail(result.data.email)
  if (existing) {
    return res.status(409).json({ error: 'Email déjà utilisé' })
  }

  const user = await authService.register(result.data)

  res.status(201).json(toUserDto(user))
}

export async function login(req, res) {
  const result = loginSchema.safeParse(req.body)
  if (!result.success) {
    return res.status(400).json({ errors: z.flattenError(result.error).fieldErrors })
  }

  const token = await authService.login(result.data)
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
