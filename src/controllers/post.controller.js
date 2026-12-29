import * as Post from '#models/post.model.js'
import { listQueriesSchema } from '#validators/post.validator.js'
import { validate } from '#validators/validate.js'

export async function list(req, res) {
  const query = validate(listQueriesSchema, req.query)
  const { posts, total } = await Post.findAll(query)

  res.json({
    data: posts,
    meta: { page: query.page, take: query.take, total }
  })
}
