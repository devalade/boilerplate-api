import { z } from 'zod'
import { registerSchema, loginSchema } from '#validators/auth.js'
import { updateTaskSchema } from '#validators/tasks.js'
import { userSchema, taskSchema, errorSchema, validationErrorSchema, toSchema } from '#docs/schemas.js'
import { documentedPaths } from '#docs/route.js'

// La documentation est générée à partir des schémas Zod des validateurs.
// Quand un validateur change, la documentation change avec lui.
// Les routes déclarées avec route() (src/docs/route.js) s'ajoutent toutes seules.

function ref(name) {
  return { $ref: `#/components/schemas/${name}` }
}

function body(name) {
  return {
    required: true,
    content: { 'application/json': { schema: ref(name) } }
  }
}

function response(description, schema) {
  if (!schema) {
    return { description }
  }
  return {
    description,
    content: { 'application/json': { schema } }
  }
}

const invalid = response('Données invalides', ref('ValidationError'))
const unauthorized = response('Jeton manquant ou invalide', ref('Error'))
const notFound = response('Ressource introuvable', ref('Error'))

const withToken = [{ bearerAuth: [] }]
const idParam = {
  name: 'id',
  in: 'path',
  required: true,
  schema: { type: 'integer', minimum: 1 }
}

const baseDocument = {
  openapi: '3.1.0',
  info: {
    title: 'Boilerplate API',
    version: '1.0.0',
    description: 'Authentification, tâches et WebSocket (ws://localhost:3000/ws?token=<jeton>).'
  },
  servers: [{ url: 'http://localhost:3000' }],
  tags: [{ name: 'Authentification' }, { name: 'Tâches' }],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }
    },
    schemas: {
      User: toSchema(userSchema),
      Task: toSchema(taskSchema),
      RegisterInput: toSchema(registerSchema),
      LoginInput: toSchema(loginSchema),
      UpdateTaskInput: toSchema(updateTaskSchema),
      Error: toSchema(errorSchema),
      ValidationError: toSchema(validationErrorSchema)
    }
  },
  paths: {
    '/api/auth/register': {
      post: {
        tags: ['Authentification'],
        summary: 'Créer un compte',
        requestBody: body('RegisterInput'),
        responses: {
          201: response('Compte créé', ref('User')),
          400: invalid,
          409: response('Email déjà utilisé', ref('Error'))
        }
      }
    },
    '/api/auth/login': {
      post: {
        tags: ['Authentification'],
        summary: 'Se connecter et recevoir un jeton',
        requestBody: body('LoginInput'),
        responses: {
          200: response('Jeton de connexion', toSchema(z.object({ token: z.string() }))),
          400: invalid,
          401: response('Email ou mot de passe incorrect', ref('Error')),
          429: response('Trop de tentatives', ref('Error'))
        }
      }
    },
    '/api/auth/me': {
      get: {
        tags: ['Authentification'],
        summary: 'Lire le profil connecté',
        security: withToken,
        responses: {
          200: response('Profil', ref('User')),
          401: unauthorized
        }
      }
    },
    '/api/tasks': {
      get: {
        tags: ['Tâches'],
        summary: 'Lister mes tâches',
        security: withToken,
        responses: {
          200: response('Liste des tâches', { type: 'array', items: ref('Task') }),
          401: unauthorized
        }
      }
    },
    '/api/tasks/{id}': {
      parameters: [idParam],
      get: {
        tags: ['Tâches'],
        summary: 'Lire une tâche',
        security: withToken,
        responses: {
          200: response('Tâche', ref('Task')),
          401: unauthorized,
          404: notFound
        }
      },
      patch: {
        tags: ['Tâches'],
        summary: 'Modifier une tâche',
        security: withToken,
        requestBody: body('UpdateTaskInput'),
        responses: {
          200: response('Tâche modifiée', ref('Task')),
          400: invalid,
          401: unauthorized,
          404: notFound
        }
      },
      delete: {
        tags: ['Tâches'],
        summary: 'Supprimer une tâche',
        security: withToken,
        responses: {
          204: response('Tâche supprimée'),
          401: unauthorized,
          404: notFound
        }
      }
    }
  }
}

// Assemble le document : les routes écrites ci-dessus et celles déclarées avec route().
export function buildOpenapiDocument() {
  const paths = { ...baseDocument.paths }
  for (const [path, operations] of Object.entries(documentedPaths)) {
    paths[path] = { ...paths[path], ...operations }
  }
  return { ...baseDocument, paths }
}
