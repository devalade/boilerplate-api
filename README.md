# Boilerplate API Node.js

Un point de départ pour vos projets : Express 5, Prisma 7 (SQLite), Zod 4, une authentification par jeton, un CRUD d'exemple et un WebSocket. Tout est en JavaScript.

## Démarrer

```bash
npm install
cp .env.example .env
npx prisma migrate dev
npx prisma generate
npm run seed
npm run dev
```

Le serveur écoute sur `http://localhost:3000`.

Comptes créés par `npm run seed` :

| Email | Mot de passe |
| --- | --- |
| alice@exemple.com | motdepasse |
| bob@exemple.com | motdepasse |

Pensez à changer `JWT_SECRET` dans `.env` (16 caractères au minimum). Le serveur refuse de démarrer si une variable manque ou est invalide.

## Les dossiers

```
prisma/schema.prisma   Les tables de la base
src/
  server.js            Démarre le serveur HTTP et le WebSocket
  app.js               Configure Express et branche les routes
  env.js               Vérifie les variables d'environnement au démarrage
  routes/              Associe une URL à une fonction du contrôleur
  controllers/         Orchestre le parcours d'une requête
  validators/          Les schémas Zod qui vérifient les entrées
  services/            Les actions métier
  models/              Les seuls fichiers qui parlent à la base
  dtos/                Choisit les champs renvoyés au client
  middlewares/         Authentification, limite de requêtes, erreurs
  utils/               Les outils réutilisables, comme QueryBuilderSearch
  websocket/           Le temps réel
  docs/                La documentation OpenAPI
tests/                 Les tests de l'API
lint/                  Les règles de code propres au projet
lib/                   Les outils en ligne de commande (génération d'openapi.json)
```

Les fichiers portent le nom de la ressource au singulier, puis leur rôle : `task.router.js`, `task.controller.js`, `task.service.js`, `task.model.js`, `task.validator.js`.

## Les imports

Le caractère `#` remplace le dossier `src/`, grâce au champ `imports` de `package.json`. Plus besoin de compter les `../` :

```js
import * as Task from '#models/task.model.js'
import { prisma } from '#prisma.js'
```

## Le parcours d'une requête

Dans un contrôleur, toujours dans cet ordre :

1. Valider les entrées.
2. Faire les autres contrôles avant d'écrire dans la base.
3. Appeler les services qui utilisent ces données.
4. Répondre au client.

`src/controllers/task.controller.js` suit ce parcours.

## Les routes

| Méthode | URL | Rôle | Jeton |
| --- | --- | --- | --- |
| GET | `/health` | Vérifie que le serveur répond | Non |
| POST | `/api/auth/register` | Crée un compte | Non |
| POST | `/api/auth/login` | Ouvre une session et renvoie les jetons | Non |
| POST | `/api/auth/refresh` | Échange le jeton de rafraîchissement | Non |
| POST | `/api/auth/logout` | Ferme la session | Non |
| GET | `/api/auth/me` | Renvoie le profil connecté | Oui |
| GET | `/api/tasks` | Liste mes tâches | Oui |
| POST | `/api/tasks` | Crée une tâche | Oui |
| GET | `/api/tasks/:id` | Lit une tâche | Oui |
| PATCH | `/api/tasks/:id` | Modifie une tâche | Oui |
| DELETE | `/api/tasks/:id` | Supprime une tâche | Oui |
| GET | `/api/posts` | Liste les articles | Non |

Pour les routes protégées, ajoutez l'en-tête `Authorization: Bearer <jeton>`.

Exemple avec Yaak :

1. `POST /api/auth/login` avec `{ "email": "alice@exemple.com", "password": "motdepasse" }`.
2. Copiez le `token` de la réponse.
3. `POST /api/tasks` avec `{ "title": "Ma première tâche" }` et l'en-tête `Authorization`.

## La session

`POST /api/auth/login` renvoie deux jetons :

| Jeton | Durée | Rôle |
| --- | --- | --- |
| `token` | 30 minutes | À envoyer dans `Authorization` à chaque requête |
| `refreshToken` | 7 jours | À envoyer à `/api/auth/refresh` pour recevoir deux nouveaux jetons |

Un `refreshToken` ne sert qu'une fois : gardez toujours le dernier reçu. Si un ancien revient, la session est fermée et il faut se reconnecter.

Côté client, quand une requête reçoit une réponse 401, rafraîchissez puis recommencez une fois. Partagez la même demande entre toutes les requêtes, sinon deux rafraîchissements simultanés ferment la session :

```js
let refreshing = null

function refreshSession() {
  refreshing ??= sendRefresh().finally(() => {
    refreshing = null
  })
  return refreshing
}
```

`sendRefresh()` est votre fonction qui appelle `/api/auth/refresh` et enregistre les deux jetons reçus.

## Les règles unique et exists

`src/utils/db-rules.js` ajoute deux règles Zod qui interrogent la base à travers un modèle :

```js
email: z.email().check(unique(User.findByEmail, 'Email déjà utilisé'))
projectId: z.int().check(exists(Project.findById, 'Projet introuvable'))
```

Utilisez alors `await validateAsync(schema, data)` au lieu de `validate(schema, data)`. L'erreur arrive avec celles des autres champs, dans une réponse 400.

- Gardez `@unique` dans le schéma Prisma : deux requêtes simultanées peuvent passer `unique()` ensemble. La base refuse alors la deuxième, qui reçoit une réponse 409.
- `exists()` ne vérifie pas à qui appartient la ligne. Faites ce contrôle dans le contrôleur.

## La recherche

`QueryBuilderSearch` (`src/utils/query-builder-search.js`) construit les options de `findMany()`. Utilisez-le dans un modèle, comme dans `src/models/post.model.js` :

```js
const options = new QueryBuilderSearch()
  .search(search, { textFields: ['titre', 'contenu'], numberFields: ['id'] })
  .sort(sort)
  .paginate({ page, take })
  .build()

const posts = await prisma.post.findMany(options)
const total = await prisma.post.count({ where: options.where })
```

Pour limiter les résultats à un utilisateur, ajoutez `.where({ userId })`.

Pour chercher dans une relation, écrivez le chemin avec des points : `'user.name'`, ou `'tasks.some.title'` si la relation contient plusieurs lignes.

Le client choisit le tri avec `sort`. Un `-` devant le champ inverse l'ordre. Les champs autorisés sont listés dans le validateur avec `z.enum()` : tout autre champ reçoit une réponse 400.

Exemples :

- `GET /api/posts?search=node&sort=-titre&page=1&take=10`
- `GET /api/tasks?done=false&search=express&sort=title&page=1&take=10`

Les deux listes renvoient une page de résultats et le nombre total : `{ "data": [...], "meta": { "page": 1, "take": 10, "total": 63 } }`.

`src/utils/query-builder.js` contient une version plus courte, `QueryBuilder`, qui lance aussi la requête. Le projet utilise `QueryBuilderSearch`, car l'appel à Prisma reste visible dans le modèle :

```js
const { data, total } = await new QueryBuilder(prisma.post)
  .search(['titre', 'contenu'], query.search)
  .sort(query.sort)
  .paginate(query.page, query.take)
  .run()
```

## La documentation OpenAPI

La documentation est générée à partir des schémas Zod, dans `src/docs/openapi.js`.

Quand vous ajoutez une route, décrivez-la dans `paths`, dans ce fichier.

| Adresse ou commande | Rôle |
| --- | --- |
| `http://localhost:3000/docs` | La page pour lire et essayer les routes |
| `http://localhost:3000/openapi.json` | Le document OpenAPI |
| `npm run openapi` | Écrit le fichier `openapi.json` |

Dans Yaak, importez `openapi.json` pour créer toutes les requêtes d'un coup.

Sur la page `/docs`, cliquez sur « Authorize » et collez votre jeton pour essayer les routes protégées.

## Le WebSocket

Dans Yaak, créez une requête WebSocket vers :

```
ws://localhost:3000/ws?token=<jeton>
```

Le serveur envoie des messages de la forme `{ "event": "...", "data": ... }` :

| Événement | Quand |
| --- | --- |
| `connected` | La connexion est acceptée |
| `task:created` | Une de mes tâches est créée |
| `task:updated` | Une de mes tâches est modifiée |
| `task:deleted` | Une de mes tâches est supprimée |
| `pong` | En réponse au message `{ "event": "ping" }` |
| `echo` | En réponse au message `{ "event": "echo", "data": { "text": "bonjour" } }` |
| `error` | Le message envoyé est illisible, inconnu ou invalide |

Gardez la connexion ouverte, créez une tâche avec l'API : le message arrive tout de suite.

Le dossier `src/websocket/` :

| Fichier | Rôle |
| --- | --- |
| `index.js` | Démarre le WebSocket et suit les étapes d'une connexion |
| `core/auth.js` | Vérifie le jeton |
| `core/connections.js` | Retient les connexions ouvertes et leur envoie des messages |
| `messages.js` | Déclare les routes des messages entrants |
| `core/router.js` | Lit le JSON, valide les données avec Zod et appelle la route |
| `core/heartbeat.js` | Ferme les connexions mortes, avec un ping toutes les 30 secondes |

Dans `src/websocket/messages.js`, ajoutez une route par événement avant `export default router`. Le schéma Zod est facultatif. Chaque fonction reçoit l’identifiant de l’utilisateur connecté, les données du message et une fonction `reply` qui répond uniquement à cette connexion.

```js
router.on('profile', ({ userId, reply }) => {
  reply('profile', { userId })
})

const greetSchema = z.object({ name: z.string().min(1) })

router.on('greet', greetSchema, ({ data, reply }) => {
  reply('greeting', { message: `Bonjour ${data.name}` })
})
```

Pour envoyer un événement depuis un service :

```js
import { sendToUser } from '#websocket/index.js'

sendToUser(userId, 'task:created', task)
```

## Ajouter une ressource

Pour ajouter par exemple des `projects`, copiez ce qui existe pour `tasks` :

1. Ajoutez le modèle dans `prisma/schema.prisma`, puis lancez `npx prisma migrate dev` et `npx prisma generate`.
2. Créez `src/models/project.model.js`.
3. Créez `src/validators/project.validator.js`.
4. Créez `src/services/project.service.js`.
5. Créez `src/controllers/project.controller.js`.
6. Créez `src/routes/project.router.js` et branchez-le dans `src/app.js`.
7. Décrivez les routes dans `src/docs/openapi.js`.
8. Ajoutez des tests dans `tests/`.

## Les conventions

`npm run lint` vérifie le code avec Oxlint et refuse :

- CommonJS : `require()`, `module.exports` et les fichiers `.cjs`. Utilisez `import` et `export`.
- Un fichier mal nommé, par exemple `src/routes/tasks.js` au lieu de `src/routes/task.router.js`.
- Un contrôleur importé sous un autre nom que `TaskController`, `AuthController`, etc.
- Un import de `#prisma.js` dans une route, un contrôleur ou un service : seuls les modèles parlent à la base.

Les règles du projet sont dans `lint/project-rules.js`, la configuration dans `oxlint.config.js`.

## Les commandes

| Commande | Rôle |
| --- | --- |
| `npm run dev` | Lance le serveur et le relance à chaque modification |
| `npm start` | Lance le serveur |
| `npm run seed` | Remplit la base avec des données d'exemple |
| `npm run migrate` | Crée une migration et régénère le client Prisma |
| `npm run openapi` | Écrit le fichier `openapi.json` |
| `npm run lint` | Vérifie le code et les conventions |
| `npm run lint:fix` | Corrige ce qui peut l'être automatiquement |
| `npm test` | Lance les tests |
