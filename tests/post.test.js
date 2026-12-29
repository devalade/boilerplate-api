import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import { app } from '#app.js'
import { prisma } from '#prisma.js'
import { login } from './helpers.js'

const article = { titre: 'Bonjour', contenu: 'Un article' }

function createPost(token) {
  return request(app)
    .post('/api/posts')
    .set('Authorization', `Bearer ${token}`)
    .send(article)
}

function removePost(token, id) {
  return request(app)
    .delete(`/api/posts/${id}`)
    .set('Authorization', `Bearer ${token}`)
}

describe('Rôles et permissions', () => {
  it('laisse un ADMIN créer et supprimer un article', async () => {
    const token = await login('alice@exemple.com')
    const created = await createPost(token)
    assert.equal(created.status, 201)
    assert.equal(created.body.titre, 'Bonjour')

    assert.equal((await removePost(token, created.body.id)).status, 204)
    assert.equal((await removePost(token, created.body.id)).status, 404)
  })

  it('répond 401 sans jeton et 403 sans la permission', async () => {
    const anonymous = await request(app).post('/api/posts').send(article)
    assert.equal(anonymous.status, 401)

    const token = await login('bob@exemple.com')
    assert.equal((await createPost(token)).status, 403)
    assert.equal((await removePost(token, 1)).status, 403)
  })

  it('applique un changement de rôle sans nouvelle connexion', async () => {
    const token = await login('alice@exemple.com')
    await prisma.user.update({ where: { email: 'alice@exemple.com' }, data: { role: 'USER' } })
    assert.equal((await createPost(token)).status, 403)
  })

  it('ne laisse pas choisir son rôle à l\'inscription', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'eve@exemple.com', name: 'Eve', password: 'motdepasse', role: 'ADMIN' })
    assert.equal(res.status, 201)
    assert.equal(res.body.role, 'USER')
  })
})
