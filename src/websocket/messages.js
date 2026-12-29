import { z } from 'zod'
import { createRouter } from '#websocket/core/router.js'

const router = createRouter()

router.on('ping', ({ reply }) => {
  reply('pong', null)
})

const echoSchema = z.object({ text: z.string().min(1).max(200) })
router.on('echo', echoSchema, ({ data, reply }) => {
  reply('echo', data)
})

export default router
