import { prisma } from '#prisma.js'

export function findByEmail(email) {
  return prisma.user.findUnique({
    where: { email }
  })
}

export function findById(id) {
  return prisma.user.findUnique({
    where: { id }
  })
}

export function updateAvatar(id, avatar) {
  return prisma.user.update({
    where: { id },
    data: { avatar }
  })
}

export function create(data) {
  return prisma.user.create({ data })
}
