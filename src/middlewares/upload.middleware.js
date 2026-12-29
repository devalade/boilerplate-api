import multer from 'multer'
import { BadRequestError, PayloadTooLargeError } from '#errors.js'

const MAX_IMAGE_BYTES = 2 * 1024 * 1024

const IMAGE_EXTENSIONS = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp'
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_BYTES, files: 1 }
})

/**
 * Lit l'image du champ indiqué, la vérifie et la place dans req.file. Le contrôleur
 * reçoit donc toujours une image acceptée, qu'il enregistre avec saveFile(req.file).
 * Avant cela, elle reste en mémoire : rien n'est écrit sur le disque.
 *
 * Le type est celui annoncé par le client, qui peut mentir. L'extension vient de
 * notre liste : un faux fichier est servi comme une image, jamais comme une page.
 */
export function uploadImage(field) {
  const readFile = upload.single(field)

  return (req, res, next) => {
    readFile(req, res, (error) => {
      if (error?.code === 'LIMIT_FILE_SIZE') {
        return next(new PayloadTooLargeError('Image trop lourde, 2 Mo au maximum'))
      }
      const extension = IMAGE_EXTENSIONS[req.file?.mimetype]
      if (error || !extension) {
        return next(new BadRequestError(`Envoyez une image PNG, JPEG ou WebP dans le champ ${field}`))
      }
      req.file.extension = extension
      next()
    })
  }
}
