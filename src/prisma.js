import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3'
import { PrismaClient } from '@prisma/client'
import { env } from '#env.js'

const adapter = new PrismaBetterSqlite3({
  url: env.DATABASE_URL
})

export const prisma = new PrismaClient({
  adapter
})

/**
 * Le mode WAL permet de lire la base pendant une écriture.
 * SQLite retient ce réglage dans le fichier de la base et crée deux fichiers
 * à côté : .db-wal et .db-shm. Ne les supprimez pas quand le serveur tourne.
 */
await prisma.$queryRaw`PRAGMA journal_mode = WAL`
