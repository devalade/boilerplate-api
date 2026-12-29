/**
 * QueryBuilderSearch
 *
 * Construit les options de findMany() étape par étape.
 * La classe ne parle pas à la base : c'est le modèle qui lance la requête.
 *
 * Exemple :
 *
 *   const options = new QueryBuilderSearch()
 *     .where({ userId })
 *     .search('node', { textFields: ['title', 'user.name'], numberFields: ['id'] })
 *     .sort('-createdAt')
 *     .paginate({ page: 1, take: 10 })
 *     .build()
 *
 *   prisma.task.findMany(options)
 *   prisma.task.count({ where: options.where })
 *
 * Méthodes :
 *
 *   where(filter)      Ajoute un filtre Prisma obligatoire. Un champ qui vaut
 *                      undefined est ignoré.
 *   search(text, ...)  Cherche le texte dans au moins un des champs. Les champs de
 *                      numberFields servent seulement si le texte est un entier.
 *                      Un texte vide n'ajoute aucun filtre.
 *   sort(value)        'title' trie de A à Z, '-title' de Z à A. L'id départage
 *                      les lignes égales pour garder des pages stables.
 *   paginate(...)      La première page porte le numéro 1.
 *   build()            Renvoie { where, orderBy, take, skip }.
 *
 * Relations : écrivez le chemin avec des points.
 *
 *   'user.name'         Une relation vers une seule ligne (recherche et tri).
 *   'tasks.some.title'  Une relation vers plusieurs lignes (recherche seulement).
 *
 * Sécurité : si le client choisit le tri, limitez les champs autorisés dans le
 * validateur avec z.enum().
 */

const MAX_INT = 2_147_483_647

function nest(path, value) {
  return path.split('.').reduceRight((nested, key) => ({ [key]: nested }), value)
}

export class QueryBuilderSearch {
  #filters = []
  #options = {}

  where(filter) {
    this.#filters.push(filter)
    return this
  }

  search(text, { textFields = [], numberFields = [] }) {
    const value = text?.trim()
    if (!value) {
      return this
    }

    const conditions = textFields.map((field) => nest(field, { contains: value }))
    if (/^\d+$/.test(value) && Number(value) <= MAX_INT) {
      conditions.push(...numberFields.map((field) => nest(field, Number(value))))
    }
    return this.where({ OR: conditions })
  }

  sort(value) {
    const direction = value.startsWith('-') ? 'desc' : 'asc'
    const field = value.replace('-', '')

    this.#options.orderBy = [nest(field, direction)]
    if (field !== 'id') {
      this.#options.orderBy.push({ id: direction })
    }
    return this
  }

  paginate({ page, take }) {
    this.#options.take = take
    this.#options.skip = take * (page - 1)
    return this
  }

  build() {
    return { where: { AND: this.#filters }, ...this.#options }
  }
}
