import { validate } from '#validators/validate.js'
import { registerSchema, loginSchema } from '#validators/auth.js'
import * as User from '#models/user.js'
import * as authService from '#services/auth.js'
import { ConflictError, NotFoundError, UnauthorizedError } from '#errors.js'
import { toUserDto } from '#dtos/user.dto.js'

// Creer un compte
export async function register(req, res) {
  // validation des données
  const data = validate(registerSchema, req.body)

  // Verifie que notre utilisateur n'a pas de compte
  const existing = await User.findByEmail(data.email)
  if (existing) {
    throw new ConflictError('Email déjà utilisé')
  }

  const user = await authService.register(data)

  res.status(201).json(toUserDto(user))
}

export async function login(req, res) {
  const data = validate(loginSchema, req.body)

  const token = await authService.login(data)
  if (!token) {
    throw new UnauthorizedError('Email ou mot de passe incorrect')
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
