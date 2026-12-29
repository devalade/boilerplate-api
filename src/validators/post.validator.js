import { z } from 'zod'

export const listQueriesSchema = z.object({
  take: z.coerce.number().int().positive().max(50).optional().default(50),
  page: z.coerce.number().int().positive().optional().default(1),
  search: z.coerce.string().optional(),
  sort: z.enum(['id', '-id', 'titre', '-titre']).optional().default('id')
})
