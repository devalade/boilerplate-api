import { z } from 'zod'

export const listTasksSchema = z.object({
  take: z.coerce.number().int().positive().max(50).optional().default(50),
  page: z.coerce.number().int().positive().optional().default(1),
  search: z.string().optional(),
  done: z.enum(['true', 'false']).transform((value) => value === 'true').optional(),
  sort: z.enum(['createdAt', '-createdAt', 'title', '-title']).optional().default('-createdAt')
})

export const createTaskSchema = z.object({
  title: z.string().trim().min(1).max(200)
})

export const updateTaskSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  done: z.boolean().optional()
})
