import { createServer } from 'node:http'
import { app } from './app.js'
import { setupWebSocket } from './websocket/index.js'

const port = process.env.PORT ?? 3000

// Express et le WebSocket partagent le même serveur HTTP.
const server = createServer(app)
setupWebSocket(server)

server.listen(port)
