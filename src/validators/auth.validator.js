import { z } from 'zod'
import * as User from '#models/user.model.js'
import { unique } from '#utils/db-rules.js'

export const registerSchema = z.object({
  email: z.email().toLowerCase().check(unique(User.findByEmail, 'Email déjà utilisé')),
  name: z.string().min(2).max(50),
  password: z.string().min(8)
})

export const loginSchema = z.object({
  email: z.email().toLowerCase(),
  password: z.string()
})

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1).max(200)
})
