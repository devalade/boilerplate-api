import { Router } from 'express'
import * as PostController from '#controllers/post.controller.js'

const router = Router()

router.get('/', PostController.list)

export default router
