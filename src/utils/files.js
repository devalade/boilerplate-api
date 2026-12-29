import { randomUUID } from 'node:crypto'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { env } from '#env.js'

/**
 * Les fichiers envoyés par les utilisateurs
 *
 *   findImageExtension   Reconnaît une image à ses premiers octets. Le nom et le
 *                        type envoyés par le client peuvent mentir.
 *   saveFile             Écrit le fichier avec un nom aléatoire et renvoie ce nom.
 *                        Le nom d'origine n'est jamais utilisé.
 *   removeFile           Supprime un fichier, sans erreur s'il est déjà absent.
 */

export function findImageExtension(buffer) {
  if (buffer.toString('hex', 0, 8) === '89504e470d0a1a0a') {
    return 'png'
  }
  if (buffer.toString('hex', 0, 3) === 'ffd8ff') {
    return 'jpg'
  }
  if (buffer.toString('latin1', 0, 4) === 'RIFF' && buffer.toString('latin1', 8, 12) === 'WEBP') {
    return 'webp'
  }
  return null
}

export async function saveFile(buffer, extension) {
  const name = `${randomUUID()}.${extension}`
  await mkdir(env.UPLOAD_DIR, { recursive: true })
  await writeFile(join(env.UPLOAD_DIR, name), buffer)
  return name
}

export function removeFile(name) {
  return rm(join(env.UPLOAD_DIR, name), { force: true })
}
