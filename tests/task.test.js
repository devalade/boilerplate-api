import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import { app } from '#app.js'
import { prisma } from '#prisma.js'
import { QueryBuilderSearch } from '#utils/query-builder-search.js'
import { createTask, login } from './helpers.js'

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
    assert.equal(list.body.data.length, 1)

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
    assert.equal(list.body.data.length, 0)
  })

  it('filtre, cherche et trie mes tâches', async () => {
    const alice = await login('alice@exemple.com')
    const bob = await login('bob@exemple.com')
    const first = await createTask(alice, 'Réviser Express')
    await createTask(alice, 'Réviser Prisma')
    await createTask(alice, 'Dormir')
    await createTask(bob, 'Réviser Zod')
    const auth = { Authorization: `Bearer ${alice}` }
    await request(app).patch(`/api/tasks/${first.body.id}`).set(auth).send({ done: true })

    async function titles(query) {
      const res = await request(app).get('/api/tasks').set(auth).query(query)
      assert.equal(res.status, 200)
      return res.body.data.map((task) => task.title)
    }
    assert.deepEqual(await titles({}), ['Dormir', 'Réviser Prisma', 'Réviser Express'])
    assert.deepEqual(await titles({ search: 'Réviser', sort: 'title' }), ['Réviser Express', 'Réviser Prisma'])
    assert.deepEqual(await titles({ done: 'true' }), ['Réviser Express'])
    assert.deepEqual(await titles({ done: 'false', sort: 'title' }), ['Dormir', 'Réviser Prisma'])

    const invalid = await request(app).get('/api/tasks').set(auth).query({ sort: 'userId' })
    assert.equal(invalid.status, 400)
  })

  it('découpe mes tâches en pages et compte seulement les miennes', async () => {
    const alice = await login('alice@exemple.com')
    await createTask(alice, 'A')
    await createTask(alice, 'B')
    await createTask(alice, 'C')
    await createTask(await login('bob@exemple.com'), 'D')

    const res = await request(app)
      .get('/api/tasks')
      .set('Authorization', `Bearer ${alice}`)
      .query({ sort: 'title', take: 2, page: 2 })
    assert.deepEqual(res.body.data.map((task) => task.title), ['C'])
    assert.deepEqual(res.body.meta, { page: 2, take: 2, total: 3 })
  })

  it('refuse un identifiant invalide', async () => {
    const token = await login('alice@exemple.com')
    const res = await request(app)
      .get('/api/tasks/abc')
      .set('Authorization', `Bearer ${token}`)
    assert.equal(res.status, 400)
  })
})

describe('QueryBuilderSearch avec des relations', () => {
  it('cherche et trie à travers les relations', async () => {
    await createTask(await login('alice@exemple.com'), 'Réviser Express')
    await createTask(await login('bob@exemple.com'), 'Réviser Prisma')

    const byUser = new QueryBuilderSearch()
      .search('Alice', { textFields: ['title', 'user.name'] })
      .build()
    const tasks = await prisma.task.findMany(byUser)
    assert.deepEqual(tasks.map((task) => task.title), ['Réviser Express'])

    const sorted = await prisma.task.findMany(new QueryBuilderSearch().sort('-user.name').build())
    assert.deepEqual(sorted.map((task) => task.title), ['Réviser Prisma', 'Réviser Express'])

    const byTask = new QueryBuilderSearch()
      .search('Prisma', { textFields: ['tasks.some.title'] })
      .build()
    const users = await prisma.user.findMany(byTask)
    assert.deepEqual(users.map((user) => user.name), ['Bob'])
  })
})
