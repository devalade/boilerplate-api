import { describe, it, after } from 'node:test'
import assert from 'node:assert/strict'
import { rm } from 'node:fs/promises'
import request from 'supertest'
import { app } from '#app.js'
import { env } from '#env.js'
import { login } from './helpers.js'

const png = Buffer.from('89504e470d0a1a0a00000000', 'hex')

async function sendAvatar(buffer, { field = 'avatar', contentType = 'image/png' } = {}) {
  const token = await login('bob@exemple.com')
  return request(app)
    .put('/api/auth/me/avatar')
    .set('Authorization', `Bearer ${token}`)
    .attach(field, buffer, { filename: '../photo.png', contentType })
}

describe('Photo de profil', () => {
  after(() => rm(env.UPLOAD_DIR, { recursive: true, force: true }))

  it('enregistre l\'image, la sert et supprime l\'ancienne', async () => {
    const first = await sendAvatar(png)
    assert.equal(first.status, 200)
    assert.match(first.body.avatarUrl, /^\/uploads\/[\da-f-]+\.png$/)

    const image = await request(app).get(first.body.avatarUrl)
    assert.equal(image.status, 200)
    assert.equal(image.headers['content-type'], 'image/png')
    assert.equal(image.headers['cross-origin-resource-policy'], 'cross-origin')
    assert.deepEqual(image.body, png)

    const second = await sendAvatar(png)
    assert.equal((await request(app).get(first.body.avatarUrl)).status, 404)
    assert.equal((await request(app).get(second.body.avatarUrl)).status, 200)
  })

  it('refuse un autre type de fichier, un mauvais champ et une requête sans fichier', async () => {
    assert.equal((await sendAvatar(Buffer.from('<script>'), { contentType: 'text/html' })).status, 400)
    assert.equal((await sendAvatar(png, { field: 'photo' })).status, 400)

    const token = await login('bob@exemple.com')
    const empty = await request(app)
      .put('/api/auth/me/avatar')
      .set('Authorization', `Bearer ${token}`)
    assert.equal(empty.status, 400)
  })

  it('sert un faux PNG comme une image, jamais comme une page', async () => {
    const sent = await sendAvatar(Buffer.from('<script>'))
    const image = await request(app).get(sent.body.avatarUrl)
    assert.equal(image.headers['content-type'], 'image/png')
    assert.equal(image.headers['x-content-type-options'], 'nosniff')
  })

  it('refuse une image de plus de 2 Mo', async () => {
    const res = await sendAvatar(Buffer.concat([png, Buffer.alloc(2 * 1024 * 1024)]))
    assert.equal(res.status, 413)
  })

  it('demande un jeton', async () => {
    const res = await request(app).put('/api/auth/me/avatar')
    assert.equal(res.status, 401)
  })
})
