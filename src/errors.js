// Les erreurs de l'application. Lancez-les avec throw : le middleware
// src/middlewares/error.middleware.js les transforme en réponse JSON avec le bon statut.

export class AppError extends Error {
  constructor(message, status) {
    super(message)
    this.status = status
  }
}

// 400 : la requête est mal formée.
export class BadRequestError extends AppError {
  constructor(message = 'Requête invalide') {
    super(message, 400)
  }
}

// 400 : les données ne respectent pas le schéma Zod.
export class ValidationError extends AppError {
  constructor(errors) {
    super('Données invalides', 400)
    this.errors = errors
  }
}

// 401 : l'utilisateur n'est pas connecté, ou ses identifiants sont faux.
export class UnauthorizedError extends AppError {
  constructor(message = 'Authentification requise') {
    super(message, 401)
  }
}

// 403 : l'utilisateur est connecté mais n'a pas le droit de faire cette action.
export class ForbiddenError extends AppError {
  constructor(message = 'Action interdite') {
    super(message, 403)
  }
}

// 404 : la ressource n'existe pas.
export class NotFoundError extends AppError {
  constructor(resource) {
    super(`${resource} introuvable`, 404)
  }
}

// 413 : le fichier envoyé est trop lourd.
export class PayloadTooLargeError extends AppError {
  constructor(message = 'Fichier trop lourd') {
    super(message, 413)
  }
}

// 429 : le client a envoyé trop de requêtes.
export class TooManyRequestsError extends AppError {
  constructor(message = 'Trop de requêtes') {
    super(message, 429)
  }
}

// 409 : la demande est en conflit avec l'état actuel, par exemple un email déjà pris.
export class ConflictError extends AppError {
  constructor(message = 'Conflit') {
    super(message, 409)
  }
}
