import { z } from 'zod'
import { send } from '#websocket/connections.js'

// Tout message du client doit avoir cette forme : { event, data }.
const messageSchema = z.object({
  event: z.string(),
  data: z.unknown().optional()
})

// Les messages que le client peut envoyer.
// Chaque événement a un schéma Zod pour ses données et une fonction qui le traite.
// Pour en accepter un nouveau, ajoutez une entrée ici.
const handlers = {
  ping: {
    schema: z.unknown(),
    handle(socket) {
      send(socket, 'pong', null)
    }
  },
  echo: {
    schema: z.object({ text: z.string().min(1).max(200) }),
    handle(socket, data) {
      send(socket, 'echo', { text: data.text })
    }
  }
}

// Lit un message reçu, le valide, puis appelle la fonction de son événement.
// En cas de problème, le client reçoit un événement "error".
export function handleMessage(socket, raw) {
  const message = messageSchema.safeParse(parseJson(raw))
  if (!message.success) {
    return send(socket, 'error', { message: 'Message illisible' })
  }

  const handler = handlers[message.data.event]
  if (!handler) {
    return send(socket, 'error', { message: 'Événement inconnu' })
  }

  const data = handler.schema.safeParse(message.data.data)
  if (!data.success) {
    return send(socket, 'error', {
      message: 'Données invalides',
      errors: z.flattenError(data.error).fieldErrors
    })
  }

  try {
    handler.handle(socket, data.data)
  } catch {
    send(socket, 'error', { message: 'Erreur interne' })
  }
}

function parseJson(raw) {
  try {
    return JSON.parse(raw.toString())
  } catch {
    return null
  }
}
