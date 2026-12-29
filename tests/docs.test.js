import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import { app } from '#app.js'

describe('Documentation', () => {
  it('décrit toutes les routes de l\'API', async () => {
    const res = await request(app).get('/openapi.json')
    assert.equal(res.status, 200)
    assert.deepEqual(Object.keys(res.body.paths), [
      '/api/auth/register',
      '/api/auth/login',
      '/api/auth/refresh',
      '/api/auth/logout',
      '/api/auth/me',
      '/api/auth/me/avatar',
      '/api/tasks',
      '/api/tasks/{id}',
      '/api/posts',
      '/api/posts/{id}'
    ])
    const createTask = res.body.paths['/api/tasks'].post
    assert.deepEqual(createTask.requestBody.content['application/json'].schema, {
      $ref: '#/components/schemas/CreateTaskInput'
    })
    assert.deepEqual(res.body.components.schemas.CreateTaskInput.required, ['title'])
    assert.ok(createTask.responses[201])
    assert.ok(res.body.paths['/api/tasks'].get)
  })

  it('affiche la page de documentation', async () => {
    const res = await request(app).get('/docs/')
    assert.equal(res.status, 200)
    assert.match(res.text, /swagger-ui/)
  })
})
