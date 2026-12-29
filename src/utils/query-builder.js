import { QueryBuilderSearch } from '#utils/query-builder-search.js'

/**
 * QueryBuilder
 *
 * La version courte de QueryBuilderSearch : elle lance aussi la requête.
 * Le projet utilise QueryBuilderSearch, où l'appel à Prisma reste visible dans
 * le modèle. Cette classe montre une autre façon de faire. Utilisez-la seulement
 * dans un modèle, car elle parle à la base.
 *
 * Exemple :
 *
 *   const { data, total } = await new QueryBuilder(prisma.post)
 *     .search(['titre', 'contenu'], query.search)
 *     .sort(query.sort)
 *     .paginate(query.page, query.take)
 *     .run()
 *
 * Méthodes :
 *
 *   where(filter)           Ajoute un filtre obligatoire.
 *   search(fields, text)    Cherche le texte dans au moins un des champs. Un
 *                           troisième argument facultatif liste les champs
 *                           numériques : search(['titre'], '12', ['id']).
 *   sort(value)             'titre' ou '-titre'.
 *   paginate(page, take)    La première page porte le numéro 1.
 *   run()                   Renvoie { data, total }.
 */
export class QueryBuilder {
  #model
  #builder = new QueryBuilderSearch()

  constructor(model) {
    this.#model = model
  }

  where(filter) {
    this.#builder.where(filter)
    return this
  }

  search(fields, text, numberFields = []) {
    this.#builder.search(text, { textFields: fields, numberFields })
    return this
  }

  sort(value) {
    this.#builder.sort(value)
    return this
  }

  paginate(page, take) {
    this.#builder.paginate({ page, take })
    return this
  }

  async run() {
    const options = this.#builder.build()
    const [data, total] = await Promise.all([
      this.#model.findMany(options),
      this.#model.count({ where: options.where })
    ])
    return { data, total }
  }
}
