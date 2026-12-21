import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { pinoHttp } from 'pino-http'
import authRoutes from '#routes/auth.js'
import tasksRoutes from '#routes/tasks.js'
import docsRoutes from '#routes/docs.js'
import { errorHandler } from '#middlewares/errors.js'
import { apiLimiter } from '#middlewares/rate-limit.js'
import { env } from '#env.js'

export const app = express()
app.use(helmet())
app.use(cors())
app.use(apiLimiter)
app.use(pinoHttp({
  enabled: env.NODE_ENV !== 'test'
}))
app.use(express.json())

app.get('/health', (req, res) => {
  res.json({ status: 'ok' })
})
app.use('/api/auth', authRoutes)
app.use('/api/tasks', tasksRoutes)
app.use(docsRoutes)

app.use(errorHandler)
