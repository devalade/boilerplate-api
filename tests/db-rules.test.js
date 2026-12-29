import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import express from 'express'
import request from 'supertest'
import { z } from 'zod'
import { app } from '#app.js'
import { errorHandler } from '#middlewares/error.middleware.js'
import * as User from '#models/user.model.js'
import { exists } from '#utils/db-rules.js'
import { validateAsync } from '#validators/validate.js'
import './helpers.js'

function register(data) {
  return request(app)
    .post('/api/auth/register')
    .send({ email: 'chloe@exemple.com', name: 'Chloé', password: 'motdepasse', ...data })
}

describe('Règles unique et exists', () => {
  it('renvoie l\'email déjà utilisé avec les autres erreurs', async () => {
    const res = await register({ email: 'Alice@Exemple.com', name: 'A' })
    assert.equal(res.status, 400)
    assert.deepEqual(res.body.errors.email, ['Email déjà utilisé'])
    assert.ok(res.body.errors.name)
  })

  it('ne crée qu\'un compte pour deux inscriptions simultanées', async () => {
    const results = await Promise.all([register(), register()])
    const [created, refused] = results.map((res) => res.status).sort((a, b) => a - b)
    assert.equal(created, 201)
    assert.ok([400, 409].includes(refused))
  })

  it('répond 409 quand la base refuse un doublon', async () => {
    const server = express()
    server.post('/', () => User.create({ email: 'alice@exemple.com', name: 'Alice', passwordHash: 'x' }))
    server.use(errorHandler)
    const res = await request(server).post('/')
    assert.equal(res.status, 409)
  })

  it('refuse une ligne qui n\'existe pas', async () => {
    const schema = z.object({
      email: z.email().check(exists(User.findByEmail, 'Utilisateur introuvable'))
    })
    assert.deepEqual(await validateAsync(schema, { email: 'bob@exemple.com' }), { email: 'bob@exemple.com' })
    await assert.rejects(validateAsync(schema, { email: 'zoe@exemple.com' }), {
      errors: { email: ['Utilisateur introuvable'] }
    })
  })
})
