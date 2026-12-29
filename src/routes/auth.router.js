import { Router } from 'express'
import * as AuthController from '#controllers/auth.controller.js'
import { authenticate } from '#middlewares/authenticate.middleware.js'
import { loginLimiter } from '#middlewares/rate-limit.middleware.js'
import { uploadImage } from '#middlewares/upload.middleware.js'

const router = Router()
router.post('/register', AuthController.register)
router.post('/login', loginLimiter, AuthController.login)
router.post('/refresh', AuthController.refresh)
router.post('/logout', AuthController.logout)
router.get('/me', authenticate, AuthController.getMe)
router.put('/me/avatar', authenticate, uploadImage('avatar'), AuthController.updateAvatar)

export default router
