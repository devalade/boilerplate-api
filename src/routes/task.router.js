import { Router } from 'express'
import * as TaskController from '#controllers/task.controller.js'
import { authenticate } from '#middlewares/authenticate.middleware.js'

const router = Router()
router.use(authenticate)

router.get('/', TaskController.list)
router.post('/', TaskController.create)
router.get('/:id', TaskController.getOne)
router.patch('/:id', TaskController.update)
router.delete('/:id', TaskController.remove)

export default router
