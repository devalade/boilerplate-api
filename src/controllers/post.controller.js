import * as Post from '#models/post.model.js'
import { createPostSchema, listQueriesSchema } from '#validators/post.validator.js'
import { idParamSchema } from '#validators/params.validator.js'
import { validate } from '#validators/validate.js'
import { NotFoundError } from '#errors.js'

export async function list(req, res) {
  const query = validate(listQueriesSchema, req.query)
  const { posts, total } = await Post.findAll(query)

  res.json({
    data: posts,
    meta: { page: query.page, take: query.take, total }
  })
}

export async function create(req, res) {
  const data = validate(createPostSchema, req.body)

  const post = await Post.create(data)

  res.status(201).json(post)
}

export async function remove(req, res) {
  const { id } = validate(idParamSchema, req.params)

  const post = await Post.findById(id)
  if (!post) {
    throw new NotFoundError('Article')
  }

  await Post.remove(id)

  res.status(204).end()
}
