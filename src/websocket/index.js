import { WebSocketServer } from 'ws'
import { getUserId } from '#websocket/core/auth.js'
import { addConnection, send } from '#websocket/core/connections.js'
import router from '#websocket/messages.js'
import { startHeartbeat, watchConnection } from '#websocket/core/heartbeat.js'

export { sendToUser } from '#websocket/core/connections.js'

// Branche le WebSocket sur le serveur HTTP, à l'adresse /ws.
// Le client se connecte avec son jeton : ws://localhost:3000/ws?token=...
export function setupWebSocket(server) {
  const wss = new WebSocketServer({ server, path: '/ws' })
  startHeartbeat(wss)

  wss.on('connection', (socket, req) => {
    // 1. Vérifier le jeton.
    const userId = getUserId(req)
    if (!userId) {
      socket.close(1008, 'Jeton invalide')
      return
    }

    // 2. Enregistrer la connexion pour pouvoir lui écrire plus tard.
    addConnection(socket, userId)
    watchConnection(socket)
    send(socket, 'connected', { userId })

    // 3. Écouter les messages envoyés par le client.
    router.listen(socket)
  })
}
