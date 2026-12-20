import { z } from 'zod'

// Les schémas des réponses de l'API, utilisés par la documentation.

export const userSchema = z.object({
  id: z.number().int(),
  email: z.email(),
  name: z.string()
})

export const taskSchema = z.object({
  id: z.number().int(),
  title: z.string(),
  done: z.boolean(),
  createdAt: z.iso.datetime(),
  userId: z.number().int()
})

export const errorSchema = z.object({
  error: z.string()
})

export const validationErrorSchema = z.object({
  errors: z.record(z.string(), z.array(z.string()))
})

// Transforme un schéma Zod en schéma JSON pour OpenAPI.
export function toSchema(zodSchema) {
  const { $schema, ...schema } = z.toJSONSchema(zodSchema, { io: 'input' })
  return schema
}
