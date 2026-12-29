import { registerSchema, loginSchema, refreshTokenSchema } from '#validators/auth.validator.js'
import { createPostSchema, listQueriesSchema } from '#validators/post.validator.js'
import { createTaskSchema, listTasksSchema, updateTaskSchema } from '#validators/task.validator.js'
import { userSchema, taskSchema, postSchema, metaSchema, tokensSchema, errorSchema, validationErrorSchema, toSchema } from '#docs/schemas.js'

// La documentation est générée à partir des schémas Zod des validateurs.
// Quand un validateur change, la documentation change avec lui.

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

// Une page de résultats : { data: [...], meta: { page, take, total } }.
function page(description, name) {
  return response(description, {
    type: 'object',
    required: ['data', 'meta'],
    properties: {
      data: { type: 'array', items: ref(name) },
      meta: ref('Meta')
    }
  })
}

const invalid = response('Données invalides', ref('ValidationError'))
const unauthorized = response('Jeton manquant ou invalide', ref('Error'))
const forbidden = response('Permission manquante', ref('Error'))
const notFound = response('Ressource introuvable', ref('Error'))

const withToken = [{ bearerAuth: [] }]
const idParam = {
  name: 'id',
  in: 'path',
  required: true,
  schema: { type: 'integer', minimum: 1 }
}

// Transforme un schéma Zod en paramètres d'URL, par exemple ?search=node&sort=title.
function queryParams(zodSchema) {
  return Object.entries(toSchema(zodSchema).properties)
    .map(([name, schema]) => ({ name, in: 'query', schema }))
}

export const openapiDocument = {
  openapi: '3.1.0',
  info: {
    title: 'Boilerplate API',
    version: '1.0.0',
    description: 'Authentification, tâches et WebSocket (ws://localhost:3000/ws?token=<jeton>).'
  },
  servers: [{ url: 'http://localhost:3000' }],
  tags: [{ name: 'Authentification' }, { name: 'Tâches' }, { name: 'Articles' }],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }
    },
    schemas: {
      User: toSchema(userSchema),
      Task: toSchema(taskSchema),
      Post: toSchema(postSchema),
      CreatePostInput: toSchema(createPostSchema),
      Meta: toSchema(metaSchema),
      RegisterInput: toSchema(registerSchema),
      LoginInput: toSchema(loginSchema),
      RefreshInput: toSchema(refreshTokenSchema),
      Tokens: toSchema(tokensSchema),
      CreateTaskInput: toSchema(createTaskSchema),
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
          409: response('Email pris au même moment par une autre requête', ref('Error'))
        }
      }
    },
    '/api/auth/login': {
      post: {
        tags: ['Authentification'],
        summary: 'Se connecter et recevoir les jetons',
        requestBody: body('LoginInput'),
        responses: {
          200: response('Jetons de connexion', ref('Tokens')),
          400: invalid,
          401: response('Email ou mot de passe incorrect', ref('Error')),
          429: response('Trop de tentatives', ref('Error'))
        }
      }
    },
    '/api/auth/refresh': {
      post: {
        tags: ['Authentification'],
        summary: 'Échanger le jeton de rafraîchissement contre de nouveaux jetons',
        requestBody: body('RefreshInput'),
        responses: {
          200: response('Nouveaux jetons', ref('Tokens')),
          400: invalid,
          401: response('Session expirée', ref('Error'))
        }
      }
    },
    '/api/auth/logout': {
      post: {
        tags: ['Authentification'],
        summary: 'Fermer la session',
        requestBody: body('RefreshInput'),
        responses: {
          204: response('Session fermée'),
          400: invalid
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
    '/api/auth/me/avatar': {
      put: {
        tags: ['Authentification'],
        summary: 'Changer ma photo de profil',
        security: withToken,
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                required: ['avatar'],
                properties: { avatar: { type: 'string', format: 'binary' } }
              }
            }
          }
        },
        responses: {
          200: response('Profil modifié', ref('User')),
          400: response('Image absente ou format refusé', ref('Error')),
          401: unauthorized,
          404: notFound,
          413: response('Image de plus de 2 Mo', ref('Error'))
        }
      }
    },
    '/api/tasks': {
      get: {
        tags: ['Tâches'],
        summary: 'Lister mes tâches',
        security: withToken,
        parameters: queryParams(listTasksSchema),
        responses: {
          400: invalid,
          200: page('Liste des tâches', 'Task'),
          401: unauthorized
        }
      },
      post: {
        tags: ['Tâches'],
        summary: 'Créer une tâche',
        security: withToken,
        requestBody: body('CreateTaskInput'),
        responses: {
          201: response('Tâche créée', ref('Task')),
          400: invalid,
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
    },
    '/api/posts': {
      get: {
        tags: ['Articles'],
        summary: 'Lister les articles',
        parameters: queryParams(listQueriesSchema),
        responses: {
          200: page('Liste des articles', 'Post'),
          400: invalid
        }
      },
      post: {
        tags: ['Articles'],
        summary: 'Créer un article (ADMIN)',
        security: withToken,
        requestBody: body('CreatePostInput'),
        responses: {
          201: response('Article créé', ref('Post')),
          400: invalid,
          401: unauthorized,
          403: forbidden
        }
      }
    },
    '/api/posts/{id}': {
      parameters: [idParam],
      delete: {
        tags: ['Articles'],
        summary: 'Supprimer un article (ADMIN)',
        security: withToken,
        responses: {
          204: response('Article supprimé'),
          400: invalid,
          401: unauthorized,
          403: forbidden,
          404: notFound
        }
      }
    }
  }
}
