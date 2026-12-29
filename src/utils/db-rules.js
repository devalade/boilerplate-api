import { z } from 'zod'

/**
 * Des règles Zod qui interrogent la base
 *
 *   unique(find, message)   Refuse la valeur si find() trouve une ligne.
 *   exists(find, message)   Refuse la valeur si find() ne trouve rien.
 *
 * find est une fonction d'un modèle qui reçoit la valeur du champ :
 *
 *   email: z.email().check(unique(User.findByEmail, 'Email déjà utilisé'))
 *   projectId: z.int().check(exists(Project.findById, 'Projet introuvable'))
 *
 * Un schéma qui contient une de ces règles se vérifie avec validateAsync().
 *
 * Attention à exists() : il dit que la ligne existe, pas que l'utilisateur a le
 * droit de s'en servir. Ce contrôle reste dans le contrôleur.
 *
 * Attention à unique() : deux requêtes simultanées peuvent passer la règle en
 * même temps. Gardez toujours @unique dans le schéma Prisma. La deuxième écriture
 * échoue alors, et le middleware d'erreurs répond 409.
 */

export function unique(find, message = 'Cette valeur existe déjà') {
  return z.refine(async (value) => !(await find(value)), { error: message })
}

export function exists(find, message = 'Cette valeur est introuvable') {
  return z.refine(async (value) => Boolean(await find(value)), { error: message })
}
