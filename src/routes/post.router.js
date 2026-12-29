import { Router } from 'express'
import * as PostController from '#controllers/post.controller.js'
import { authenticate } from '#middlewares/authenticate.middleware.js'
import { authorize } from '#middlewares/authorize.middleware.js'

const router = Router()

router.get('/', PostController.list)
router.post('/', authenticate, authorize('post:create'), PostController.create)
router.delete('/:id', authenticate, authorize('post:delete'), PostController.remove)

export default router
