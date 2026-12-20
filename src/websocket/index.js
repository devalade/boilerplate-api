import { WebSocketServer, WebSocket } from 'ws'
import jwt from 'jsonwebtoken'

let wss

// Branche le WebSocket sur le serveur HTTP, à l'adresse /ws.
// Le client se connecte avec son jeton : ws://localhost:3000/ws?token=...
export function setupWebSocket(server) {
  wss = new WebSocketServer({ server, path: '/ws' })

  wss.on('connection', (socket, req) => {
    const url = new URL(req.url, 'http://localhost')
    const token = url.searchParams.get('token') ?? ''

    try {
      const user = jwt.verify(token, process.env.JWT_SECRET)
      socket.userId = user.id
    } catch {
      socket.close(1008, 'Jeton invalide')
      return
    }

    send(socket, 'connected', { userId: socket.userId })

    socket.on('message', (raw) => {
      const message = parseMessage(raw)
      if (message?.event === 'ping') {
        send(socket, 'pong', null)
      }
    })
  })
}

// Envoie un événement à toutes les connexions d'un utilisateur.
export function sendToUser(userId, event, data) {
  if (!wss) {
    return
  }
  for (const socket of wss.clients) {
    if (socket.userId === userId && socket.readyState === WebSocket.OPEN) {
      send(socket, event, data)
    }
  }
}

function send(socket, event, data) {
  socket.send(JSON.stringify({ event, data }))
}

function parseMessage(raw) {
  try {
    return JSON.parse(raw.toString())
  } catch {
    return null
  }
}
