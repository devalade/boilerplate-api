/**
 * Explique une erreur au développeur
 *
 *   why     Ce que l'erreur veut dire.
 *   cause   Le message d'origine et la ligne du projet où l'erreur est née.
 *   fix     Ce qu'il faut essayer.
 *
 * Le middleware d'erreurs ajoute ces trois champs à la réponse en développement
 * seulement : en production, ils révéleraient le code et la base.
 *
 * Pour expliquer une nouvelle erreur, ajoutez une ligne dans HELP. La clé est le
 * code de l'erreur (Prisma), son type (Express), sa classe ou son statut HTTP.
 */

const HELP = {
  P2002: {
    why: 'Une autre ligne a déjà cette valeur dans un champ @unique.',
    fix: 'Envoyez une autre valeur, ou ajoutez la règle unique() au schéma Zod.'
  },
  P2003: {
    why: 'La ligne pointe vers une autre ligne qui n\'existe pas, ou une autre ligne dépend encore d\'elle.',
    fix: 'Vérifiez l\'identifiant de la relation, par exemple avec la règle exists().'
  },
  P2021: {
    why: 'La table n\'existe pas dans la base.',
    fix: 'Lancez npx prisma migrate dev, puis npx prisma generate.'
  },
  P2022: {
    why: 'Une colonne n\'existe pas dans la base.',
    fix: 'Lancez npx prisma migrate dev, puis npx prisma generate.'
  },
  P2025: {
    why: 'La ligne à modifier ou à supprimer n\'existe pas.',
    fix: 'Cherchez la ligne avant, et lancez NotFoundError si elle est absente.'
  },
  PrismaClientValidationError: {
    why: 'Les données données à Prisma ne correspondent pas au schéma.',
    fix: 'Comparez les champs avec prisma/schema.prisma. Si le schéma a changé, lancez npx prisma generate.'
  },
  $ZodAsyncError: {
    why: 'Le schéma Zod interroge la base, mais il est vérifié sans attendre.',
    fix: 'Remplacez validate() par await validateAsync().'
  },
  'entity.parse.failed': {
    why: 'Le corps de la requête n\'est pas du JSON valide.',
    fix: 'Vérifiez les guillemets, les virgules et les accolades du corps envoyé.'
  },
  400: {
    why: 'Les données envoyées ne respectent pas les règles de la route.',
    fix: 'Corrigez les champs indiqués. Les règles sont dans src/validators/ et sur la page /docs.'
  },
  401: {
    why: 'La requête n\'est pas authentifiée, ou les identifiants sont faux.',
    fix: 'Connectez-vous avec POST /api/auth/login, puis envoyez l\'en-tête Authorization: Bearer <jeton>.'
  },
  403: {
    why: 'L\'utilisateur est connecté, mais n\'a pas le droit de faire cette action.',
    fix: 'Utilisez un compte qui a ce droit, ou modifiez les droits du rôle dans src/utils/permissions.js.'
  },
  413: {
    why: 'Le corps de la requête ou le fichier envoyé est trop lourd.',
    fix: 'Envoyez un fichier plus petit. La limite des images est dans src/middlewares/upload.middleware.js.'
  },
  404: {
    why: 'La route ou la ligne demandée n\'existe pas, ou elle appartient à un autre utilisateur.',
    fix: 'Vérifiez la méthode, l\'URL et l\'identifiant. Les routes sont sur la page /docs.'
  },
  409: {
    why: 'La demande est en conflit avec les données déjà enregistrées.',
    fix: 'Relisez la ligne actuelle, puis envoyez une autre valeur.'
  },
  429: {
    why: 'Trop de requêtes ont été envoyées en peu de temps.',
    fix: 'Attendez 15 minutes, ou relancez le serveur en développement.'
  }
}

const UNKNOWN = {
  why: 'Le code a lancé une erreur qui n\'était pas prévue.',
  fix: 'Ouvrez le fichier indiqué dans cause. Le détail complet est dans le terminal du serveur.'
}

const PROJECT_FILE = /\/((?:src|tests)\/[^:)]+:\d+)/
const IGNORED_FILE = /src\/(errors|validators\/validate)\.js/

function findLocation(error) {
  return (error.stack ?? '')
    .split('\n')
    .map((line) => line.match(PROJECT_FILE)?.[1])
    .find((file) => file && !IGNORED_FILE.test(file))
}

export function explainError(error) {
  const { why, fix } = HELP[error.code]
    ?? HELP[error.type]
    ?? HELP[error.constructor.name]
    ?? HELP[error.status]
    ?? UNKNOWN

  const message = error.errors
    ? `Champs refusés : ${Object.keys(error.errors).join(', ')}`
    : String(error.message).trim().split('\n').at(-1)
  const location = findLocation(error)

  return { why, cause: location ? `${message} (${location})` : message, fix }
}
