import { describe, it, before, after } from 'node:test'
import assert from 'node:assert/strict'
import express from 'express'
import request from 'supertest'
import { z } from 'zod'
import { app } from '#app.js'
import { env } from '#env.js'
import { errorHandler } from '#middlewares/error.middleware.js'
import * as Task from '#models/task.model.js'
import { validate } from '#validators/validate.js'
import './helpers.js'

function failWith(action) {
  const server = express()
  server.use((req, res, next) => {
    req.log = { error() {} }
    next()
  })
  server.get('/', action)
  server.use(errorHandler)
  return request(server).get('/')
}

function crash() {
  throw new TypeError('détail secret')
}

describe('Erreurs en développement', () => {
  before(() => {
    env.NODE_ENV = 'development'
  })
  after(() => {
    env.NODE_ENV = 'test'
  })

  it('explique des champs invalides', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'non' })
    assert.equal(res.status, 400)
    assert.ok(res.body.errors.email)
    assert.match(res.body.cause, /^Champs refusés : email, password \(src\/controllers\/auth\.controller\.js:\d+\)$/)
    assert.ok(res.body.why)
    assert.ok(res.body.fix)
  })

  it('explique un JSON illisible et une route inconnue', async () => {
    const json = await request(app).post('/api/auth/login').type('json').send('{"a":')
    assert.equal(json.status, 400)
    assert.match(json.body.why, /JSON/)

    const route = await request(app).get('/api/task')
    assert.equal(route.status, 404)
    assert.equal(route.body.error, 'Route GET /api/task introuvable')
    assert.ok(route.body.fix)
  })

  it('explique une erreur de Prisma et un oubli de validateAsync', async () => {
    const prismaError = await failWith(() => Task.update(999_999, { done: true }))
    assert.equal(prismaError.status, 500)
    assert.match(prismaError.body.fix, /NotFoundError/)

    const schema = z.string().refine(async () => true)
    const zodError = await failWith(() => validate(schema, 'x'))
    assert.match(zodError.body.fix, /validateAsync/)
  })

  it('montre la ligne d\'une erreur imprévue', async () => {
    const res = await failWith(crash)
    assert.equal(res.body.error, 'Erreur interne')
    assert.match(res.body.cause, /^détail secret \(tests\/errors\.test\.js:\d+\)$/)
  })
})

describe('Erreurs en production', () => {
  before(() => {
    env.NODE_ENV = 'production'
  })
  after(() => {
    env.NODE_ENV = 'test'
  })

  it('ne révèle rien', async () => {
    const crashed = await failWith(crash)
    assert.deepEqual(crashed.body, { error: 'Erreur interne' })

    const refused = await request(app).get('/api/tasks')
    assert.deepEqual(refused.body, { error: 'Jeton invalide' })
  })
})
