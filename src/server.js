import { createServer } from 'node:http'
import { app } from '#app.js'
import { setupWebSocket } from '#websocket/index.js'
import { env } from '#env.js'

// Express et le WebSocket partagent le même serveur HTTP.
const server = createServer(app)
setupWebSocket(server)

server.listen(env.PORT)
