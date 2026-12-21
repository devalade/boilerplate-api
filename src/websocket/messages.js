import { send } from '#websocket/connections.js'

// Les messages que le client peut envoyer : une fonction par événement.
// Pour en accepter un nouveau, ajoutez une fonction ici.
const handlers = {
  ping(socket) {
    send(socket, 'pong', null)
  }
}

// Lit un message reçu et appelle la fonction qui correspond à son événement.
// Les messages illisibles ou inconnus sont ignorés.
export function handleMessage(socket, raw) {
  const message = parseMessage(raw)
  const handler = handlers[message?.event]
  if (handler) {
    handler(socket, message.data)
  }
}

function parseMessage(raw) {
  try {
    return JSON.parse(raw.toString())
  } catch {
    return null
  }
}
