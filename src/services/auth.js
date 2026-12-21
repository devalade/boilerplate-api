import argon2 from 'argon2'
import jwt from 'jsonwebtoken'
import * as User from '#models/user.js'
import { env } from '#env.js'

export async function register({ email, name, password }) {
  const passwordHash = await argon2.hash(password)
  return User.create({ email, name, passwordHash })
}

export async function login({ email, password }) {
  const user = await User.findByEmail(email)
  const valid = user && (await argon2.verify(user.passwordHash, password))
  if (!valid) {
    return null
  }
  return jwt.sign(
    { id: user.id },
    env.JWT_SECRET,
    { expiresIn: '24h' }
  )
}
