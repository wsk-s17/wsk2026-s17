import type { FastifyInstance } from 'fastify'
import { hasZodFastifySchemaValidationErrors } from 'fastify-type-provider-zod'
import { AppError } from '../errors.js'

/**
 * Единый формат ошибок:
 * - 400 валидации: { message: "Validation failed", errors: [{ path, message }] }
 * - остальные 4xx: { message }
 * - 5xx: { message: "Internal Server Error" }, детали только в лог
 */
export function registerErrorHandling(app: FastifyInstance): void {
  app.setErrorHandler((error, request, reply) => {
    if (hasZodFastifySchemaValidationErrors(error)) {
      return reply.code(400).send({
        message: 'Validation failed',
        errors: error.validation.map((issue) => ({
          path: `${error.validationContext ?? ''}${issue.instancePath.replaceAll('/', '.')}`,
          message: issue.message,
        })),
      })
    }

    if (error instanceof AppError) {
      return reply.code(error.statusCode).send({ message: error.message })
    }

    // Ошибки самого Fastify с 4xx (битый JSON, неподдерживаемый Content-Type и т.п.)
    if (isClientError(error)) {
      return reply.code(error.statusCode).send({ message: error.message })
    }

    request.log.error(error)
    return reply.code(500).send({ message: 'Internal Server Error' })
  })

  app.setNotFoundHandler((_request, reply) => reply.code(404).send({ message: 'Not Found' }))
}

function isClientError(error: unknown): error is { statusCode: number; message: string } {
  if (typeof error !== 'object' || error === null || !('statusCode' in error)) {
    return false
  }
  const { statusCode } = error
  return typeof statusCode === 'number' && statusCode >= 400 && statusCode < 500
}
