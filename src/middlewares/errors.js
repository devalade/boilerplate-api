export function errorHandler(err, req, res, next) {
  if (!err.status) {
    req.log.error(err)
    return res.status(500)
      .json({ error: 'Erreur interne' })
  }
  res.status(err.status)
    .json({ error: err.message })
}
