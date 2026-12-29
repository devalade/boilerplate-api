import { beforeEach, after } from 'node:test'
import request from 'supertest'
import argon2 from 'argon2'
import { app } from '#app.js'
import { apiLimiter, loginLimiter } from '#middlewares/rate-limit.middleware.js'
import { prisma } from '#prisma.js'

/**
 * Importer ce fichier vide la base et recrée Alice et Bob avant chaque test.
 */

beforeEach(async () => {
  await apiLimiter.resetKey('127.0.0.1')
  await loginLimiter.resetKey('127.0.0.1')
  await prisma.task.deleteMany()
  await prisma.user.deleteMany()

  const passwordHash = await argon2.hash('motdepasse')
  await prisma.user.createMany({
    data: [
      { email: 'alice@exemple.com', name: 'Alice', role: 'ADMIN', passwordHash },
      { email: 'bob@exemple.com', name: 'Bob', passwordHash }
    ]
  })
})

after(() => prisma.$disconnect())

export async function login(email) {
  const res = await request(app)
    .post('/api/auth/login')
    .send({ email, password: 'motdepasse' })
  return res.body.token
}

export function createTask(token, title) {
  return request(app)
    .post('/api/tasks')
    .set('Authorization', `Bearer ${token}`)
    .send({ title })
}
