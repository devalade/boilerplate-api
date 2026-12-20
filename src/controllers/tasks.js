import { z } from 'zod'
import { createTaskSchema, updateTaskSchema } from '../validators/tasks.js'
import { idParamSchema } from '../validators/params.js'
import * as Task from '../models/task.js'
import * as tasksService from '../services/tasks.js'
import { AppError, NotFoundError } from '../errors.js'

// Retrouve la tâche de l'URL et vérifie qu'elle appartient à l'utilisateur connecté.
async function findOwnTask(req) {
  const params = idParamSchema.safeParse(req.params)
  if (!params.success) {
    throw new AppError('Identifiant invalide', 400)
  }

  const task = await Task.findById(params.data.id)
  if (!task || task.userId !== req.user.id) {
    throw new NotFoundError('Tâche')
  }
  return task
}

export async function list(req, res) {
  res.json(await Task.findAllByUser(req.user.id))
}

export async function getOne(req, res) {
  res.json(await findOwnTask(req))
}

export async function create(req, res) {
  const result = createTaskSchema.safeParse(req.body)
  if (!result.success) {
    return res.status(400).json({ errors: z.flattenError(result.error).fieldErrors })
  }

  const task = await tasksService.create(req.user.id, result.data)

  res.status(201).json(task)
}

export async function update(req, res) {
  const result = updateTaskSchema.safeParse(req.body)
  if (!result.success) {
    return res.status(400).json({ errors: z.flattenError(result.error).fieldErrors })
  }

  const task = await findOwnTask(req)

  const updated = await tasksService.update(task, result.data)

  res.json(updated)
}

export async function remove(req, res) {
  const task = await findOwnTask(req)

  await tasksService.remove(task)

  res.status(204).end()
}
