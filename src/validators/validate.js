import { z } from 'zod'
import { ValidationError } from '#errors.js'

/**
 * Vérifie des données avec un schéma Zod et renvoie les données validées.
 * Si elles sont invalides, le client reçoit une réponse 400 avec le détail par
 * champ, par exemple { errors: { email: ['Invalid email'] } }.
 *
 *   validate(schema, data)              Pour la plupart des schémas.
 *   await validateAsync(schema, data)   Pour un schéma qui interroge la base,
 *                                       avec unique() ou exists().
 */

export function validate(schema, data) {
  return getData(schema.safeParse(data))
}

export async function validateAsync(schema, data) {
  return getData(await schema.safeParseAsync(data))
}

function getData(result) {
  if (!result.success) {
    throw new ValidationError(z.flattenError(result.error).fieldErrors)
  }
  return result.data
}
