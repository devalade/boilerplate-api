import { validate, validateAsync } from '#validators/validate.js'
import { registerSchema, loginSchema, refreshTokenSchema } from '#validators/auth.validator.js'
import * as User from '#models/user.model.js'
import * as authService from '#services/auth.service.js'
import * as avatarService from '#services/avatar.service.js'
import { BadRequestError, NotFoundError } from '#errors.js'
import { toUserDto } from '#dtos/user.dto.js'
import { findImageExtension } from '#utils/files.js'

export async function register(req, res) {
  const data = await validateAsync(registerSchema, req.body)

  const user = await authService.register(data)

  res.status(201).json(toUserDto(user))
}

export async function login(req, res) {
  const data = validate(loginSchema, req.body)

  res.json(await authService.login(data))
}

export async function refresh(req, res) {
  const { refreshToken } = validate(refreshTokenSchema, req.body)

  res.json(await authService.refresh(refreshToken))
}

export async function logout(req, res) {
  const { refreshToken } = validate(refreshTokenSchema, req.body)

  await authService.logout(refreshToken)

  res.status(204).end()
}

export async function getMe(req, res) {
  const user = await User.findById(req.user.id)
  if (!user) {
    throw new NotFoundError('Utilisateur')
  }
  res.json(toUserDto(user))
}

export async function updateAvatar(req, res) {
  const extension = req.file && findImageExtension(req.file.buffer)
  if (!extension) {
    throw new BadRequestError('Envoyez une image PNG, JPEG ou WebP dans le champ avatar')
  }

  const user = await User.findById(req.user.id)
  if (!user) {
    throw new NotFoundError('Utilisateur')
  }

  const updated = await avatarService.replace(user, req.file.buffer, extension)

  res.json(toUserDto(updated))
}
