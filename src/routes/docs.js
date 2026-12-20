import { Router } from 'express'
import swaggerUi from 'swagger-ui-express'
import { buildOpenapiDocument } from '../docs/openapi.js'

const router = Router()

router.get('/openapi.json', (req, res) => {
  res.json(buildOpenapiDocument())
})
router.use('/docs', swaggerUi.serve, swaggerUi.setup(null, {
  swaggerOptions: { url: '/openapi.json' }
}))

export default router
