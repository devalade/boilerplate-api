import { z } from 'zod'
import { send } from '#websocket/core/connections.js'

const messageSchema = z.object({
  event: z.string(),
  data: z.unknown().optional()
})

export function createRouter() {
  const routes = new Map()

  function on(event, schemaOrHandler, handler) {
    if (routes.has(event)) {
      throw new Error(`Événement déjà déclaré : ${event}`)
    }
    if (typeof schemaOrHandler === 'function') {
      routes.set(event, { schema: z.unknown(), handler: schemaOrHandler })
    } else {
      routes.set(event, { schema: schemaOrHandler, handler })
    }
  }

  function listen(socket) {
    function reply(event, data) {
      send(socket, event, data)
    }

    socket.on('message', (raw) => {
      void dispatch(raw, socket.userId, reply).catch(() => {
        reply('error', { message: 'Erreur interne' })
      })
    })
  }

  async function dispatch(raw, userId, reply) {
    const message = messageSchema.safeParse(parseJson(raw))
    if (!message.success) {
      return reply('error', { message: 'Message illisible' })
    }

    const route = routes.get(message.data.event)
    if (!route) {
      return reply('error', { message: 'Événement inconnu' })
    }

    const data = route.schema.safeParse(message.data.data)
    if (!data.success) {
      return reply('error', {
        message: 'Données invalides',
        errors: z.flattenError(data.error).fieldErrors
      })
    }

    await route.handler({ userId, data: data.data, reply })
  }

  return { on, listen }
}

function parseJson(raw) {
  try {
    return JSON.parse(raw.toString())
  } catch {
    return null
  }
}
