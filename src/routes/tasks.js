import { Router } from 'express'
import * as tasks from '../controllers/tasks.js'
import { authenticate } from '../middlewares/authenticate.js'
import { createTaskSchema } from '../validators/tasks.js'
import { taskSchema } from '../docs/schemas.js'
import { route } from '../docs/route.js'

const router = Router()
router.use(authenticate)

router.get('/', tasks.list)

// Cette route est déclarée avec route() au lieu de router.post('/', tasks.create).
// route() fait deux choses : elle branche la route dans Express et elle ajoute
// sa description dans la documentation OpenAPI. Il n'y a donc rien à écrire
// dans src/docs/openapi.js pour cette route.
// Les autres routes sont encore décrites à la main dans src/docs/openapi.js.
route(router, {
  method: 'post',
  path: '/',
  mountedAt: '/api/tasks',
  summary: 'Créer une tâche',
  tags: ['Tâches'],
  auth: true,
  body: createTaskSchema,
  responses: {
    201: { description: 'Tâche créée', schema: taskSchema }
  },
  handler: tasks.create
})

router.get('/:id', tasks.getOne)
router.patch('/:id', tasks.update)
router.delete('/:id', tasks.remove)

export default router
