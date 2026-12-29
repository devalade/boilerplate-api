import { ConflictError } from '#errors.js'

const PRISMA_UNIQUE_ERROR = 'P2002'

/**
 * Transforme une erreur en réponse JSON. Un doublon refusé par la base (@unique)
 * devient une réponse 409.
 */
export function errorHandler(error, req, res, next) {
  const err = error.code === PRISMA_UNIQUE_ERROR
    ? new ConflictError('Cette valeur existe déjà')
    : error

  if (!err.status) {
    req.log.error(err)
    return res.status(500)
      .json({ error: 'Erreur interne' })
  }
  if (err.errors) {
    return res.status(err.status)
      .json({ errors: err.errors })
  }
  res.status(err.status)
    .json({ error: err.message })
}
