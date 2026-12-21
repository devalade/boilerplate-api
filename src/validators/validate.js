import { z } from 'zod'
import { ValidationError } from '#errors.js'

// Vérifie des données avec un schéma Zod et renvoie les données validées.
// Si elles sont invalides, lance une erreur : le client reçoit une réponse 400
// avec le détail par champ, par exemple { errors: { email: ['Invalid email'] } }.
export function validate(schema, data) {
  const result = schema.safeParse(data)
  if (!result.success) {
    throw new ValidationError(z.flattenError(result.error).fieldErrors)
  }
  return result.data
}
