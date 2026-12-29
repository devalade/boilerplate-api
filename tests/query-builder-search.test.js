import { describe, it, beforeEach, after } from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import { app } from '#app.js'
import { prisma } from '#prisma.js'
import { QueryBuilder } from '#utils/query-builder.js'
import { QueryBuilderSearch } from '#utils/query-builder-search.js'

beforeEach(async () => {
  await prisma.post.deleteMany()
  await prisma.post.createMany({
    data: [
      { id: 1, titre: 'Node.js', contenu: 'Un serveur' },
      { id: 2, titre: 'Express', contenu: 'Des routes pour Node.js' },
      { id: 3, titre: 'Prisma', contenu: 'Une base' }
    ]
  })
})

after(() => prisma.$disconnect())

async function listIds(query) {
  const res = await request(app).get('/api/posts').query(query)
  assert.equal(res.status, 200)
  return res.body.data.map((post) => post.id)
}

describe('QueryBuilderSearch', () => {
  it('renvoie tout sans recherche ou avec une recherche vide', async () => {
    assert.deepEqual(await listIds({}), [1, 2, 3])
    assert.deepEqual(await listIds({ search: '  ' }), [1, 2, 3])
  })

  it('cherche dans le titre et le contenu', async () => {
    assert.deepEqual(await listIds({ search: 'Node' }), [1, 2])
  })

  it('cherche par identifiant', async () => {
    assert.deepEqual(await listIds({ search: '3' }), [3])
    assert.deepEqual(await listIds({ search: '3abc' }), [])
    assert.deepEqual(await listIds({ search: '99999999999' }), [])
  })

  it('découpe les résultats en pages', async () => {
    assert.deepEqual(await listIds({ take: 2, page: 2 }), [3])
  })

  it('renvoie le nombre total de résultats de la recherche', async () => {
    const res = await request(app).get('/api/posts').query({ search: 'Node', take: 1 })
    assert.equal(res.body.data.length, 1)
    assert.deepEqual(res.body.meta, { page: 1, take: 1, total: 2 })
  })

  it('trie avec un champ autorisé et refuse les autres', async () => {
    assert.deepEqual(await listIds({ sort: '-titre' }), [3, 1, 2])
    const res = await request(app).get('/api/posts').query({ sort: 'contenu' })
    assert.equal(res.status, 400)
    assert.ok(res.body.errors.sort)
  })

  it('garde les filtres obligatoires avec la recherche', () => {
    const { where } = new QueryBuilderSearch()
      .where({ userId: 1 })
      .search('node', { textFields: ['title'] })
      .build()
    assert.deepEqual(where, {
      AND: [{ userId: 1 }, { OR: [{ title: { contains: 'node' } }] }]
    })
  })
})

describe('QueryBuilder', () => {
  it('lance la requête et renvoie les lignes avec le total', async () => {
    const { data, total } = await new QueryBuilder(prisma.post)
      .search(['titre', 'contenu'], 'Node')
      .sort('-titre')
      .paginate(1, 1)
      .run()
    assert.deepEqual(data.map((post) => post.id), [1])
    assert.equal(total, 2)
  })

  it('garde les filtres obligatoires et cherche dans les champs numériques', async () => {
    const { data, total } = await new QueryBuilder(prisma.post)
      .where({ titre: 'Prisma' })
      .search(['titre'], '3', ['id'])
      .run()
    assert.deepEqual(data.map((post) => post.id), [3])
    assert.equal(total, 1)
  })
})
