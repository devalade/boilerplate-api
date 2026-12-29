import { prisma } from '#prisma.js'
import { QueryBuilderSearch } from '#utils/query-builder-search.js'

export async function findAllByUser(userId, { search, done, sort, page, take }) {
  const options = new QueryBuilderSearch()
    .where({ userId })
    .where({ done })
    .search(search, { textFields: ['title'] })
    .sort(sort)
    .paginate({ page, take })
    .build()

  const [tasks, total] = await prisma.$transaction([
    prisma.task.findMany(options),
    prisma.task.count({ where: options.where })
  ])
  return { tasks, total }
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
