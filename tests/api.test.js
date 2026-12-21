import { describe, it, beforeEach, after } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import request from 'supertest'
import argon2 from 'argon2'
import { WebSocket } from 'ws'
import { app } from '#app.js'
import { setupWebSocket } from '#websocket/index.js'
import { apiLimiter, loginLimiter } from '#middlewares/rate-limit.js'
import { prisma } from '#prisma.js'

beforeEach(async () => {
  await apiLimiter.resetKey('127.0.0.1')
  await loginLimiter.resetKey('127.0.0.1')
  await prisma.task.deleteMany()
  await prisma.user.deleteMany()

  const passwordHash = await argon2.hash('motdepasse')
  await prisma.user.createMany({
    data: [
      { email: 'alice@exemple.com', name: 'Alice', passwordHash },
      { email: 'bob@exemple.com', name: 'Bob', passwordHash }
    ]
  })
})

after(() => prisma.$disconnect())

async function login(email) {
  const res = await request(app)
    .post('/api/auth/login')
    .send({ email, password: 'motdepasse' })
  return res.body.token
}

function createTask(token, title) {
  return request(app)
    .post('/api/tasks')
    .set('Authorization', `Bearer ${token}`)
    .send({ title })
}

describe('Authentification', () => {
  it('refuse un email invalide', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'pas-un-email', name: 'Chloé', password: 'motdepasse' })
    assert.equal(res.status, 400)
    assert.ok(res.body.errors.email)
  })

  it('crée un compte sans renvoyer passwordHash', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'chloe@exemple.com', name: 'Chloé', password: 'motdepasse' })
    assert.equal(res.status, 201)
    assert.equal(res.body.passwordHash, undefined)
  })

  it('refuse un email déjà utilisé', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'alice@exemple.com', name: 'Alice', password: 'motdepasse' })
    assert.equal(res.status, 409)
  })

  it('refuse un mauvais mot de passe', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'alice@exemple.com', password: 'mauvais' })
    assert.equal(res.status, 401)
  })

  it('renvoie le profil avec un jeton valide', async () => {
    const token = await login('alice@exemple.com')
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)
    assert.equal(res.status, 200)
    assert.equal(res.body.email, 'alice@exemple.com')
  })
})

describe('Tâches', () => {
  it('refuse une requête sans jeton', async () => {
    const res = await request(app).get('/api/tasks')
    assert.equal(res.status, 401)
  })

  it('refuse un titre vide', async () => {
    const token = await login('alice@exemple.com')
    const res = await createTask(token, '   ')
    assert.equal(res.status, 400)
    assert.ok(res.body.errors.title)
  })

  it('crée, lit, modifie et supprime une tâche', async () => {
    const token = await login('alice@exemple.com')
    const auth = { Authorization: `Bearer ${token}` }

    const created = await createTask(token, 'Réviser Express')
    assert.equal(created.status, 201)
    assert.equal(created.body.done, false)
    const url = `/api/tasks/${created.body.id}`

    const list = await request(app).get('/api/tasks').set(auth)
    assert.equal(list.body.length, 1)

    const updated = await request(app).patch(url).set(auth).send({ done: true })
    assert.equal(updated.status, 200)
    assert.equal(updated.body.done, true)
    assert.equal(updated.body.title, 'Réviser Express')

    const removed = await request(app).delete(url).set(auth)
    assert.equal(removed.status, 204)

    const missing = await request(app).get(url).set(auth)
    assert.equal(missing.status, 404)
  })

  it('cache les tâches des autres utilisateurs', async () => {
    const alice = await login('alice@exemple.com')
    const bob = await login('bob@exemple.com')
    const created = await createTask(alice, 'Tâche privée')

    const res = await request(app)
      .delete(`/api/tasks/${created.body.id}`)
      .set('Authorization', `Bearer ${bob}`)
    assert.equal(res.status, 404)

    const list = await request(app)
      .get('/api/tasks')
      .set('Authorization', `Bearer ${bob}`)
    assert.equal(list.body.length, 0)
  })

  it('refuse un identifiant invalide', async () => {
    const token = await login('alice@exemple.com')
    const res = await request(app)
      .get('/api/tasks/abc')
      .set('Authorization', `Bearer ${token}`)
    assert.equal(res.status, 400)
  })
})

describe('Documentation', () => {
  it('décrit toutes les routes de l\'API', async () => {
    const res = await request(app).get('/openapi.json')
    assert.equal(res.status, 200)
    assert.deepEqual(Object.keys(res.body.paths), [
      '/api/auth/register',
      '/api/auth/login',
      '/api/auth/me',
      '/api/tasks',
      '/api/tasks/{id}'
    ])
    const createTask = res.body.paths['/api/tasks'].post
    assert.deepEqual(createTask.requestBody.content['application/json'].schema.required, ['title'])
    assert.ok(createTask.responses[201])
    assert.ok(res.body.paths['/api/tasks'].get)
  })

  it('affiche la page de documentation', async () => {
    const res = await request(app).get('/docs/')
    assert.equal(res.status, 200)
    assert.match(res.text, /swagger-ui/)
  })
})

describe('WebSocket', () => {
  const server = createServer(app)
  setupWebSocket(server)
  server.listen(0)
  after(() => {
    server.closeAllConnections()
    server.close()
  })

  function connect(token) {
    const { port } = server.address()
    return new WebSocket(`ws://localhost:${port}/ws?token=${token}`)
  }

  async function nextMessage(socket) {
    const [raw] = await once(socket, 'message')
    return JSON.parse(raw.toString())
  }

  it('ferme la connexion sans jeton valide', async () => {
    const socket = connect('faux-jeton')
    const [code] = await once(socket, 'close')
    assert.equal(code, 1008)
  })

  it('prévient le propriétaire quand une tâche est créée', async () => {
    const token = await login('alice@exemple.com')
    const socket = connect(token)
    const hello = await nextMessage(socket)
    assert.equal(hello.event, 'connected')

    const incoming = nextMessage(socket)
    await createTask(token, 'Tâche en direct')
    const message = await incoming
    assert.equal(message.event, 'task:created')
    assert.equal(message.data.title, 'Tâche en direct')

    socket.close()
  })

  it('refuse un message invalide', async () => {
    const token = await login('alice@exemple.com')
    const socket = connect(token)
    await nextMessage(socket)

    socket.send(JSON.stringify({ event: 'echo', data: { text: '' } }))
    const invalid = await nextMessage(socket)
    assert.equal(invalid.event, 'error')
    assert.ok(invalid.data.errors.text)

    socket.send(JSON.stringify({ event: 'inconnu' }))
    const unknown = await nextMessage(socket)
    assert.equal(unknown.data.message, 'Événement inconnu')

    socket.send(JSON.stringify({ event: 'echo', data: { text: 'bonjour' } }))
    const echo = await nextMessage(socket)
    assert.deepEqual(echo, { event: 'echo', data: { text: 'bonjour' } })

    socket.close()
  })

  it('répond pong à un ping', async () => {
    const token = await login('alice@exemple.com')
    const socket = connect(token)
    await nextMessage(socket)

    socket.send(JSON.stringify({ event: 'ping' }))
    const message = await nextMessage(socket)
    assert.equal(message.event, 'pong')

    socket.close()
  })
})
