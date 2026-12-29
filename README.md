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
  websocket/           Le temps réel
  docs/                La documentation OpenAPI
tests/                 Les tests de l'API
lib/                   Les outils en ligne de commande (génération d'openapi.json)
```

## Les imports

Le caractère `#` remplace le dossier `src/`, grâce au champ `imports` de `package.json`. Plus besoin de compter les `../` :

```js
import * as Task from '#models/task.js'
import { prisma } from '#prisma.js'
```

## Le parcours d'une requête

Dans un contrôleur, toujours dans cet ordre :

1. Valider les entrées.
2. Faire les autres contrôles avant d'écrire dans la base.
3. Appeler les services qui utilisent ces données.
4. Répondre au client.

`src/controllers/tasks.js` suit ce parcours.

## Les routes

| Méthode | URL | Rôle | Jeton |
| --- | --- | --- | --- |
| GET | `/health` | Vérifie que le serveur répond | Non |
| POST | `/api/auth/register` | Crée un compte | Non |
| POST | `/api/auth/login` | Renvoie un jeton | Non |
| GET | `/api/auth/me` | Renvoie le profil connecté | Oui |
| GET | `/api/tasks` | Liste mes tâches | Oui |
| POST | `/api/tasks` | Crée une tâche | Oui |
| GET | `/api/tasks/:id` | Lit une tâche | Oui |
| PATCH | `/api/tasks/:id` | Modifie une tâche | Oui |
| DELETE | `/api/tasks/:id` | Supprime une tâche | Oui |

Pour les routes protégées, ajoutez l'en-tête `Authorization: Bearer <jeton>`.

Exemple avec Yaak :

1. `POST /api/auth/login` avec `{ "email": "alice@exemple.com", "password": "motdepasse" }`.
2. Copiez le `token` de la réponse.
3. `POST /api/tasks` avec `{ "title": "Ma première tâche" }` et l'en-tête `Authorization`.

## La documentation OpenAPI

La documentation est générée à partir des schémas Zod, dans `src/docs/openapi.js`.

Il y a deux façons de documenter une route :

- La décrire à la main dans `src/docs/openapi.js`.
- La déclarer avec `route()` : la documentation se génère toute seule. `POST /api/tasks` dans `src/routes/tasks.js` sert d'exemple.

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
| `auth.js` | Vérifie le jeton |
| `connections.js` | Retient les connexions ouvertes et leur envoie des messages |
| `messages.js` | Déclare les routes des messages entrants |
| `router.js` | Lit le JSON, valide les données avec Zod et appelle la route |
| `heartbeat.js` | Ferme les connexions mortes, avec un ping toutes les 30 secondes |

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
import { sendToUser } from '../websocket/index.js'

sendToUser(userId, 'task:created', task)
```

## Ajouter une ressource

Pour ajouter par exemple des `projects`, copiez ce qui existe pour `tasks` :

1. Ajoutez le modèle dans `prisma/schema.prisma`, puis lancez `npx prisma migrate dev` et `npx prisma generate`.
2. Créez `src/models/project.js`.
3. Créez `src/validators/projects.js`.
4. Créez `src/services/projects.js`.
5. Créez `src/controllers/projects.js`.
6. Créez `src/routes/projects.js` et branchez-le dans `src/app.js`.
7. Décrivez les routes dans `src/docs/openapi.js`, ou déclarez-les avec `route()`.
8. Ajoutez des tests dans `tests/`.

## Les commandes

| Commande | Rôle |
| --- | --- |
| `npm run dev` | Lance le serveur et le relance à chaque modification |
| `npm start` | Lance le serveur |
| `npm run seed` | Remplit la base avec des données d'exemple |
| `npm run migrate` | Crée une migration et régénère le client Prisma |
| `npm run openapi` | Écrit le fichier `openapi.json` |
| `npm test` | Lance les tests |
