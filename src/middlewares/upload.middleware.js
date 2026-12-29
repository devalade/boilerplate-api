import multer from 'multer'
import { BadRequestError, PayloadTooLargeError } from '#errors.js'

const MAX_IMAGE_BYTES = 2 * 1024 * 1024

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_BYTES, files: 1 }
})

/**
 * Lit le fichier du champ indiqué et le place dans req.file. Il reste en mémoire :
 * rien n'est écrit sur le disque avant les contrôles du contrôleur.
 */
export function uploadImage(field) {
  const readFile = upload.single(field)

  return (req, res, next) => {
    readFile(req, res, (error) => {
      if (!error) {
        return next()
      }
      next(error.code === 'LIMIT_FILE_SIZE'
        ? new PayloadTooLargeError('Image trop lourde, 2 Mo au maximum')
        : new BadRequestError(`Envoyez un seul fichier, dans le champ ${field}`))
    })
  }
}
