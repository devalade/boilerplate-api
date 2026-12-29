/**
 * Les permissions de chaque rôle
 *
 * Une permission s'écrit ressource:action. Pour protéger une route, ajoutez la
 * permission ici, puis demandez-la dans la route :
 *
 *   router.post('/', authenticate, authorize('post:create'), PostController.create)
 */

const PERMISSIONS = {
  USER: [],
  ADMIN: ['post:create', 'post:delete']
}

export function hasPermission(role, permission) {
  return PERMISSIONS[role].includes(permission)
}
