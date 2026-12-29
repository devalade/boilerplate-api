import { ForbiddenError, UnauthorizedError } from '#errors.js'
import { findById } from '#models/user.model.js'
import { hasPermission } from '#utils/permissions.js'

/**
 * Refuse la requête si le rôle de l'utilisateur n'a pas la permission demandée.
 * À placer après authenticate. Le rôle est lu dans la base et non dans le jeton :
 * un changement de rôle est pris en compte tout de suite.
 */
export function authorize(permission) {
  return async (req, res, next) => {
    const user = await findById(req.user.id)
    if (!user) {
      throw new UnauthorizedError('Compte introuvable')
    }
    if (!hasPermission(user.role, permission)) {
      throw new ForbiddenError()
    }
    next()
  }
}
