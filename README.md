# Boilerplate API Node.js

API REST et WebSocket : Express 5, Prisma 7 (SQLite), Zod 4, JavaScript ESM.

## Démarrer

```bash
npm install
cp .env.example .env
npx prisma migrate dev
npx prisma generate
npm run seed
npm run dev
```

API : `http://localhost:3000`. Documentation : `http://localhost:3000/docs`.

| Compte du seed | Mot de passe | Rôle |
| --- | --- | --- |
| alice@exemple.com | motdepasse | ADMIN |
| bob@exemple.com | motdepasse | USER |

## Environnement

| Variable | Défaut | Rôle |
| --- | --- | --- |
| `DATABASE_URL` | requis | Base SQLite |
| `JWT_SECRET` | requis | 16 caractères au minimum |
| `PORT` | `3000` | Port HTTP |
| `UPLOAD_DIR` | `uploads` | Dossier des images |
| `NODE_ENV` | `production` | `npm run dev` passe en `development` |

## Commandes

| Commande | Rôle |
| --- | --- |
| `npm run dev` | Serveur avec rechargement |
| `npm start` | Serveur |
| `npm run seed` | Remplace les utilisateurs et les tâches par des exemples |
| `npm run migrate` | Crée une migration et régénère le client Prisma |
| `npm run studio` | Ouvre Prisma Studio |
| `npm run openapi` | Écrit `openapi.json` |
| `npm run lint` | Oxlint et règles du projet |
| `npm run lint:fix` | Corrections automatiques |
| `npm test` | Tests |

## Structure

```
prisma/schema.prisma   Schéma de la base
src/
  routes/              URL vers contrôleur
  controllers/         Validation, contrôles, service, réponse
  validators/          Schémas Zod
  services/            Actions métier
  models/              Accès à la base
  dtos/                Champs renvoyés au client
  middlewares/         Authentification, permissions, uploads, limites, erreurs
  utils/               Outils réutilisables
  websocket/           Temps réel
  docs/                OpenAPI
tests/
lint/                  Règles Oxlint du projet
```

Conventions vérifiées par `npm run lint` :

- Fichiers nommés `<ressource>.<rôle>.js` : `task.router.js`, `task.controller.js`.
- Contrôleurs importés avec `import * as TaskController`.
- `#prisma.js` importé seulement dans les modèles.
- ESM uniquement.

`#` est un alias de `src/` : `import * as Task from '#models/task.model.js'`.

## Routes

| Méthode | URL | Accès |
| --- | --- | --- |
| GET | `/health` | Public |
| POST | `/api/auth/register` | Public |
| POST | `/api/auth/login` | Public |
| POST | `/api/auth/refresh` | Public |
| POST | `/api/auth/logout` | Public |
| GET | `/api/auth/me` | Jeton |
| PUT | `/api/auth/me/avatar` | Jeton |
| GET, POST | `/api/tasks` | Jeton |
| GET, PATCH, DELETE | `/api/tasks/:id` | Jeton |
| GET | `/api/posts` | Public |
| POST | `/api/posts` | `post:create` |
| DELETE | `/api/posts/:id` | `post:delete` |
| GET | `/uploads/:fichier` | Public |

## Authentification

`login` renvoie `token` (JWT, 30 minutes) et `refreshToken` (7 jours, usage unique). En-tête : `Authorization: Bearer <token>`.

`POST /api/auth/refresh` renvoie deux nouveaux jetons. Réutiliser un ancien `refreshToken` ferme la session : côté client, ne lancez qu'un rafraîchissement à la fois.

## Permissions

Les rôles sont définis dans `src/utils/permissions.js`.

```js
router.post('/', authenticate, authorize('post:create'), PostController.create)
```

## Uploads

PNG, JPEG ou WebP, 2 Mo au maximum. Les fichiers sont publics.

```js
router.put('/:id/cover', authenticate, uploadImage('cover'), ProjectController.updateCover)
```

```js
const cover = await saveFile(req.file)
```

## Validation en base

```js
email: z.email().check(unique(User.findByEmail, 'Email déjà utilisé'))
projectId: z.int().check(exists(Project.findById, 'Projet introuvable'))
```

À utiliser avec `await validateAsync(schema, data)`. Gardez `@unique` dans le schéma Prisma.

## Recherche et pagination

```js
const options = new QueryBuilderSearch()
  .where({ userId })
  .search(search, { textFields: ['title', 'user.name'] })
  .sort(sort)
  .paginate({ page, take })
  .build()

const tasks = await prisma.task.findMany(options)
```

`GET /api/tasks?done=false&search=express&sort=-title&page=1&take=10`

```json
{ "data": [], "meta": { "page": 1, "take": 10, "total": 63 } }
```

`QueryBuilder` (`src/utils/query-builder.js`) est une variante qui exécute aussi la requête.

## Erreurs

Réponse : `{ "error": "..." }`, ou `{ "errors": { "champ": ["..."] } }` pour une validation. En développement, `why`, `cause` et `fix` s'ajoutent (`src/utils/explain-error.js`).

## WebSocket

`ws://localhost:3000/ws?token=<token>`, messages au format `{ "event": "...", "data": ... }`.

| Sens | Événements |
| --- | --- |
| Serveur | `connected`, `task:created`, `task:updated`, `task:deleted`, `pong`, `echo`, `error` |
| Client | `ping`, `echo` |

Message entrant, dans `src/websocket/messages.js` :

```js
router.on('greet', z.object({ name: z.string() }), ({ data, reply }) => {
  reply('greeting', { message: `Bonjour ${data.name}` })
})
```

Envoi depuis un service :

```js
sendToUser(userId, 'task:created', task)
```

## Ajouter une ressource

1. Modèle dans `prisma/schema.prisma`, puis `npm run migrate`.
2. `model`, `validator`, `service`, `controller` et `router` dans `src/`.
3. Router branché dans `src/app.js`.
4. Routes décrites dans `src/docs/openapi.js`.
5. Tests dans `tests/`.
