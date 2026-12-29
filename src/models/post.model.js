import { prisma } from '#prisma.js'
import { QueryBuilderSearch } from '#utils/query-builder-search.js'

export function create(data) {
  return prisma.post.create({ data })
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
