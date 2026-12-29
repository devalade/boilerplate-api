import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { pinoHttp } from 'pino-http'
import authRoutes from '#routes/auth.router.js'
import postsRoutes from '#routes/post.router.js'
import tasksRoutes from '#routes/task.router.js'
import uploadsRoutes from '#routes/upload.router.js'
import docsRoutes from '#routes/docs.router.js'
import { errorHandler, notFoundHandler } from '#middlewares/error.middleware.js'
import { apiLimiter } from '#middlewares/rate-limit.middleware.js'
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
app.use('/api/posts', postsRoutes)
app.use('/uploads', uploadsRoutes)
app.use(docsRoutes)

app.use(notFoundHandler)
app.use(errorHandler)
