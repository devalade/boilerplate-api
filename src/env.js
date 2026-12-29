import { z } from 'zod'

// Les variables d'environnement, vérifiées au démarrage.
// S'il en manque une, le serveur s'arrête tout de suite avec un message clair,
// au lieu de planter plus tard au milieu d'une requête.
const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().min(1),
  UPLOAD_DIR: z.string().min(1).default('uploads'),
  JWT_SECRET: z.string().min(16),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('production')
})

const result = envSchema.safeParse(process.env)
if (!result.success) {
  console.error('Variables d\'environnement invalides. Vérifiez le fichier .env :')
  console.error(z.flattenError(result.error).fieldErrors)
  process.exit(1)
}

export const env = result.data
