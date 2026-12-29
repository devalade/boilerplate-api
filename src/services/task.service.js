import  * as Task from '#models/task.model.js'
import { sendToUser } from '#websocket/index.js'

// Chaque action écrit dans la base, puis prévient l'utilisateur en temps réel.

export async function create(userId, data) {
  const task = await Task.create({ ...data, userId })
  sendToUser(userId, 'task:created', task)
  return task
}

export async function update(task, data) {
  const updated = await Task.update(task.id, data)
  sendToUser(task.userId, 'task:updated', updated)
  return updated
}

export async function remove(task) {
  await Task.remove(task.id)
  sendToUser(task.userId, 'task:deleted', { id: task.id })
}
