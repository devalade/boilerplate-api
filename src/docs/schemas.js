import { z } from 'zod'

// Les schémas des réponses de l'API, utilisés par la documentation.

export const userSchema = z.object({
  id: z.number().int(),
  email: z.email(),
  name: z.string(),
  role: z.enum(['USER', 'ADMIN']),
  avatarUrl: z.string().nullable()
})

export const taskSchema = z.object({
  id: z.number().int(),
  title: z.string(),
  done: z.boolean(),
  createdAt: z.iso.datetime(),
  userId: z.number().int()
})

export const postSchema = z.object({
  id: z.number().int(),
  titre: z.string(),
  contenu: z.string()
})

export const metaSchema = z.object({
  page: z.number().int(),
  take: z.number().int(),
  total: z.number().int()
})

export const tokensSchema = z.object({
  token: z.string(),
  refreshToken: z.string()
})

// Présents en développement seulement.
const helpFields = {
  why: z.string().optional(),
  cause: z.string().optional(),
  fix: z.string().optional()
}

export const errorSchema = z.object({
  error: z.string(),
  ...helpFields
})

export const validationErrorSchema = z.object({
  errors: z.record(z.string(), z.array(z.string())),
  ...helpFields
})

// Transforme un schéma Zod en schéma JSON pour OpenAPI.
export function toSchema(zodSchema) {
  const schema = z.toJSONSchema(zodSchema, { io: 'input' })
  delete schema.$schema
  return schema
}
