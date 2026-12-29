import { env } from '#env.js'
import { ConflictError, NotFoundError } from '#errors.js'
import { explainError } from '#utils/explain-error.js'

const PRISMA_UNIQUE_ERROR = 'P2002'

export function notFoundHandler(req) {
  throw new NotFoundError(`Route ${req.method} ${req.path}`)
}

/**
 * Transforme une erreur en réponse JSON. Un doublon refusé par la base (@unique)
 * devient une réponse 409. En développement, la réponse contient aussi why,
 * cause et fix (voir src/utils/explain-error.js).
 */
export function errorHandler(error, req, res, next) {
  const err = error.code === PRISMA_UNIQUE_ERROR
    ? new ConflictError('Cette valeur existe déjà')
    : error
  const help = env.NODE_ENV === 'development' ? explainError(error) : {}

  if (!err.status) {
    req.log.error(err)
    return res.status(500)
      .json({ error: 'Erreur interne', ...help })
  }
  if (err.errors) {
    return res.status(err.status)
      .json({ errors: err.errors, ...help })
  }
  res.status(err.status)
    .json({ error: err.message, ...help })
}
