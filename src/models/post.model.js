import { prisma } from '#prisma.js'
import { QueryBuilderSearch } from '#utils/query-builder-search.js'

export function create(data) {
  return prisma.post.create({ data })
}

export function findById(id) {
  return prisma.post.findUnique({
    where: { id }
  })
}

export function remove(id) {
  return prisma.post.delete({
    where: { id }
  })
}

export async function findAll({ search, sort, page, take }) {
  const options = new QueryBuilderSearch()
    .search(search, { textFields: ['titre', 'contenu'], numberFields: ['id'] })
    .sort(sort)
    .paginate({ page, take })
    .build()

  const [posts, total] = await prisma.$transaction([
    prisma.post.findMany(options),
    prisma.post.count({ where: options.where })
  ])
  return { posts, total }
}
