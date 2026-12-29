import * as User from '#models/user.model.js'
import { removeFile, saveFile } from '#utils/files.js'

// L'ancienne image est supprimée en dernier : si l'écriture échoue avant, elle reste valable.

export async function replace(user, buffer, extension) {
  const avatar = await saveFile(buffer, extension)
  const updated = await User.updateAvatar(user.id, avatar)
  if (user.avatar) {
    await removeFile(user.avatar)
  }
  return updated
}
