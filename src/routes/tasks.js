import { Router } from 'express'
import * as tasks from '../controllers/tasks.js'
import { authenticate } from '../middlewares/authenticate.js'

const router = Router()
router.use(authenticate)

router.get('/', tasks.list)
router.post('/', tasks.create)
router.get('/:id', tasks.getOne)
router.patch('/:id', tasks.update)
router.delete('/:id', tasks.remove)

export default router
