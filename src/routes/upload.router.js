import express, { Router } from 'express'
import helmet from 'helmet'
import { env } from '#env.js'

// Les images sont publiques. Un site sur une autre adresse a le droit de les afficher.

const router = Router()
router.use(helmet.crossOriginResourcePolicy({ policy: 'cross-origin' }))
router.use(express.static(env.UPLOAD_DIR, { index: false }))

export default router
