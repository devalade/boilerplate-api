import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import { app } from '#app.js'
import { prisma } from '#prisma.js'
import { login } from './helpers.js'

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
    assert.equal(res.status, 400)
    assert.ok(res.body.errors.email)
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

async function openSession() {
  const res = await request(app)
    .post('/api/auth/login')
    .send({ email: 'Alice@Exemple.com', password: 'motdepasse' })
  assert.equal(res.status, 200)
  return res.body
}

function refresh(refreshToken) {
  return request(app).post('/api/auth/refresh').send({ refreshToken })
}

describe('Session', () => {
  it('échange le jeton de rafraîchissement contre de nouveaux jetons', async () => {
    const session = await openSession()
    const res = await refresh(session.refreshToken)
    assert.equal(res.status, 200)
    assert.notEqual(res.body.refreshToken, session.refreshToken)

    const me = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${res.body.token}`)
    assert.equal(me.body.email, 'alice@exemple.com')
  })

  it('ferme la session si un jeton est réutilisé, sans toucher aux autres', async () => {
    const stolen = await openSession()
    const other = await openSession()
    const next = await refresh(stolen.refreshToken)

    assert.equal((await refresh(stolen.refreshToken)).status, 401)
    assert.equal((await refresh(next.body.refreshToken)).status, 401)
    assert.equal((await refresh(other.refreshToken)).status, 200)
  })

  it('accepte une seule de deux demandes simultanées', async () => {
    const { refreshToken } = await openSession()
    const results = await Promise.all([refresh(refreshToken), refresh(refreshToken)])
    assert.deepEqual(results.map((res) => res.status).sort(), [200, 401])
  })

  it('refuse un jeton expiré, inconnu ou absent', async () => {
    const { refreshToken } = await openSession()
    await prisma.refreshToken.updateMany({ data: { expiresAt: new Date(0) } })
    assert.equal((await refresh(refreshToken)).status, 401)
    assert.equal((await refresh('inconnu')).status, 401)
    assert.equal((await request(app).post('/api/auth/refresh')).status, 400)
  })

  it('ferme la session à la déconnexion', async () => {
    const { refreshToken } = await openSession()
    const res = await request(app).post('/api/auth/logout').send({ refreshToken })
    assert.equal(res.status, 204)
    assert.equal((await refresh(refreshToken)).status, 401)
  })

  it('ne garde pas le jeton en clair dans la base', async () => {
    const { refreshToken } = await openSession()
    const [row] = await prisma.refreshToken.findMany()
    assert.ok(!Object.values(row).includes(refreshToken))
  })
})
