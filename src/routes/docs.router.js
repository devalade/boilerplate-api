import { Router } from 'express'
import swaggerUi from 'swagger-ui-express'
import { openapiDocument } from '#docs/openapi.js'

const router = Router()

router.get('/openapi.json', (req, res) => {
  res.json(openapiDocument)
})
router.use('/docs', swaggerUi.serve, swaggerUi.setup(null, {
  swaggerOptions: { url: '/openapi.json' }
}))

export default router
