import { validate } from '#validators/validate.js'
import { createTaskSchema, listTasksSchema, updateTaskSchema } from '#validators/task.validator.js'
import { idParamSchema } from '#validators/params.validator.js'
import * as Task from '#models/task.model.js'
import * as tasksService from '#services/task.service.js'
import { NotFoundError } from '#errors.js'

// Retrouve la tâche de l'URL et vérifie qu'elle appartient à l'utilisateur connecté.
async function findOwnTask(req) {
  const { id } = validate(idParamSchema, req.params)

  const task = await Task.findById(id)
  if (!task || task.userId !== req.user.id) {
    throw new NotFoundError('Tâche')
  }
  return task
}

export async function list(req, res) {
  const query = validate(listTasksSchema, req.query)

  const { tasks, total } = await Task.findAllByUser(req.user.id, query)

  res.json({
    data: tasks,
    meta: { page: query.page, take: query.take, total }
  })
}

export async function getOne(req, res) {
  res.json(await findOwnTask(req))
}

export async function create(req, res) {
  const data = validate(createTaskSchema, req.body)

  const task = await tasksService.create(req.user.id, data)

  res.status(201).json(task)
}

export async function update(req, res) {
  const data = validate(updateTaskSchema, req.body)

  const task = await findOwnTask(req)

  const updated = await tasksService.update(task, data)

  res.json(updated)
}

export async function remove(req, res) {
  const task = await findOwnTask(req)

  await tasksService.remove(task)

  res.status(204).end()
}
