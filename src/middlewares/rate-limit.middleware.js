import { rateLimit } from 'express-rate-limit'
import { TooManyRequestsError } from '#errors.js'

function refuseWith(message) {
  return (req, res, next) => next(new TooManyRequestsError(message))
}

export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  handler: refuseWith('Trop de requêtes')
})

export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  skipSuccessfulRequests: true,
  handler: refuseWith('Trop de tentatives')
})
