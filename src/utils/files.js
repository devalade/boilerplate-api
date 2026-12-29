import { randomUUID } from 'node:crypto'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { env } from '#env.js'

/**
 * Les fichiers envoyés par les utilisateurs
 *
 *   saveFile     Écrit req.file avec un nom aléatoire et renvoie ce nom.
 *                Le nom d'origine n'est jamais utilisé.
 *   removeFile   Supprime un fichier, sans erreur s'il est déjà absent.
 */

export async function saveFile({ buffer, extension }) {
  const name = `${randomUUID()}.${extension}`
  await mkdir(env.UPLOAD_DIR, { recursive: true })
  await writeFile(join(env.UPLOAD_DIR, name), buffer)
  return name
}

export function removeFile(name) {
  return rm(join(env.UPLOAD_DIR, name), { force: true })
}
