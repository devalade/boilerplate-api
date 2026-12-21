import { toSchema, errorSchema, validationErrorSchema } from '#docs/schemas.js'

// Les routes déclarées avec route(), rangées comme dans un document OpenAPI.
export const documentedPaths = {}

function json(description, zodSchema) {
  return {
    description,
    content: { 'application/json': { schema: toSchema(zodSchema) } }
  }
}

// Déclare une route Express et sa documentation en une seule fois.
export function route(router, options) {
  const { method, path, mountedAt, summary, tags, auth, body, responses, handler } = options

  router[method](path, handler)

  const operation = { summary, tags, responses: {} }
  for (const [status, { description, schema }] of Object.entries(responses)) {
    operation.responses[status] = schema ? json(description, schema) : { description }
  }
  if (body) {
    operation.requestBody = {
      required: true,
      content: { 'application/json': { schema: toSchema(body) } }
    }
    operation.responses[400] = json('Données invalides', validationErrorSchema)
  }
  if (auth) {
    operation.security = [{ bearerAuth: [] }]
    operation.responses[401] = json('Jeton manquant ou invalide', errorSchema)
  }

  // Express écrit /tasks/:id, OpenAPI écrit /tasks/{id}.
  const fullPath = (mountedAt + path).replace(/\/$/, '').replace(/:(\w+)/g, '{$1}')
  documentedPaths[fullPath] = { ...documentedPaths[fullPath], [method]: operation }
}
