import cloudflare from '@cloudflare/oxlint-config'
import { defineConfig } from 'oxlint'

/**
 * La base est @cloudflare/oxlint-config. Les règles du projet s'ajoutent après.
 *
 * Les exceptions, limitées à certains fichiers :
 *
 *   import/no-namespace   Le projet importe les contrôleurs, services et modèles
 *                         avec import * as, pour lire TaskController.list ou
 *                         User.findByEmail.
 *   no-console            env.js et seed.js écrivent dans le terminal avant ou
 *                         sans le serveur, donc sans pino.
 *
 * Dans les tests, describe() et it() renvoient une promesse que node:test gère
 * lui-même : il ne faut pas l'attendre.
 */
export default defineConfig({
  ...cloudflare,
  jsPlugins: [...(cloudflare.jsPlugins ?? []), './lint/project-rules.js'],
  rules: {
    ...cloudflare.rules,
    'import/no-commonjs': 'error',
    'project/file-name': 'error',
    'project/controller-name': 'error'
  },
  overrides: [
    ...(cloudflare.overrides ?? []),
    {
      files: ['src/{routes,controllers,services,validators}/*.js', 'tests/*.js'],
      rules: { 'import/no-namespace': 'off' }
    },
    {
      files: ['src/env.js', 'seed.js'],
      rules: { 'no-console': 'off' }
    },
    {
      files: ['tests/*.js'],
      rules: {
        'typescript/no-floating-promises': ['error', {
          allowForKnownSafeCalls: [
            { from: 'package', package: 'node:test', name: ['describe', 'it', 'test'] }
          ]
        }]
      }
    },
    {
      files: ['src/{routes,controllers,services,middlewares,validators,dtos,websocket,utils}/**/*.js'],
      rules: {
        'no-restricted-imports': ['error', {
          paths: [{ name: '#prisma.js', message: 'Seuls les fichiers de src/models/ parlent à la base.' }]
        }]
      }
    }
  ]
})
