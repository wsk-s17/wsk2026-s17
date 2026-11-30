/** Ожидаемая ошибка, которую можно показать клиенту как есть. */
export class AppError extends Error {
  readonly statusCode: number

  constructor(statusCode: number, message: string) {
    super(message)
    this.name = new.target.name
    this.statusCode = statusCode
  }
}

export class BadRequestError extends AppError {
  constructor(message = 'Bad Request') {
    super(400, message)
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Unauthorized') {
    super(401, message)
  }
}
