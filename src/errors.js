export class AppError extends Error {
  constructor(message, status) {
    super(message)
    this.status = status
  }
}

export class NotFoundError extends AppError {
  constructor(resource) {
    super(`${resource} introuvable`, 404)
  }
}
