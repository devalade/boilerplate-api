import { prisma } from '../prisma.js'

export function findAllByUser(userId) {
  return prisma.task.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' }
  })
}

export function findById(id) {
  return prisma.task.findUnique({
    where: { id }
  })
}

export function create(data) {
  return prisma.task.create({ data })
}

export function update(id, data) {
  return prisma.task.update({
    where: { id },
    data
  })
}

export function remove(id) {
  return prisma.task.delete({
    where: { id }
  })
}
