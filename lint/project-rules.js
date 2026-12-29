/**
 * Les règles propres à ce projet, utilisées par oxlint.config.js.
 *
 *   file-name         Dans src/, un fichier porte le nom de la ressource puis son
 *                     rôle : task.router.js, task.controller.js, task.model.js.
 *                     Les fichiers .cjs (CommonJS) sont interdits partout.
 *   controller-name   Un contrôleur est importé avec son nom complet :
 *                     import * as TaskController from '#controllers/task.controller.js'
 */

const ROLES = {
  controllers: 'controller',
  dtos: 'dto',
  middlewares: 'middleware',
  models: 'model',
  routes: 'router',
  services: 'service',
  validators: 'validator'
}

const HELPERS = new Set(['validators/validate.js'])

const fileName = {
  create(context) {
    return {
      Program(node) {
        const path = context.filename.replaceAll('\\', '/')
        if (path.endsWith('.cjs')) {
          context.report({ node, message: 'CommonJS est interdit : utilisez un fichier .js avec import et export.' })
          return
        }

        const [, folder, file] = path.match(/\/src\/([^/]+)\/([^/]+)$/) ?? []
        const role = ROLES[folder]
        if (!role || HELPERS.has(`${folder}/${file}`)) {
          return
        }
        if (!new RegExp(`^[a-z0-9]+(-[a-z0-9]+)*\\.${role}\\.js$`).test(file)) {
          context.report({ node, message: `Nom de fichier attendu : <ressource>.${role}.js` })
        }
      }
    }
  }
}

const controllerName = {
  create(context) {
    return {
      ImportDeclaration(node) {
        const [, resource] = node.source.value.match(/\/?([\w-]+)\.controller\.js$/) ?? []
        if (!resource) {
          return
        }
        const expected = resource
          .split('-')
          .map((word) => word[0].toUpperCase() + word.slice(1))
          .join('') + 'Controller'
        const [specifier] = node.specifiers
        if (specifier?.type !== 'ImportNamespaceSpecifier' || specifier.local.name !== expected) {
          context.report({ node, message: `Écrivez : import * as ${expected} from '${node.source.value}'` })
        }
      }
    }
  }
}

export default {
  meta: { name: 'project' },
  rules: {
    'file-name': fileName,
    'controller-name': controllerName
  }
}
