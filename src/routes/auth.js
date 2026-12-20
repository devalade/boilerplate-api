import { Router } from 'express'
import * as auth from '../controllers/auth.js'
import { authenticate } from '../middlewares/authenticate.js'
import { loginLimiter } from '../middlewares/rate-limit.js'

const router = Router()
router.post('/register', auth.register)
router.post('/login', loginLimiter, auth.login)
router.get('/me', authenticate, auth.getMe)

export default router
