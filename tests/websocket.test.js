import { describe, it, after } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { WebSocket } from 'ws'
import { app } from '#app.js'
import { setupWebSocket } from '#websocket/index.js'
import { createTask, login } from './helpers.js'

async function nextMessage(socket) {
  const [raw] = await once(socket, 'message')
  return JSON.parse(raw.toString())
}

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
