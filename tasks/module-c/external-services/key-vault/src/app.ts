import Fastify, { type FastifyInstance, type FastifyServerOptions } from 'fastify'
import { serializerCompiler, validatorCompiler } from 'fastify-type-provider-zod'
import { assertionRoutes } from './modules/assertions/assertion.routes.js'
import { AssertionService } from './modules/assertions/assertion.service.js'
import type { Ed25519Signer } from './modules/signing/signer.js'
import { signingRoutes } from './modules/signing/signing.routes.js'
import type { UserRepository } from './modules/users/user.repository.js'
import type { Clock } from './shared/clock.js'
import { registerErrorHandling } from './shared/http/error-handler.js'

export interface AppDependencies {
  signer: Ed25519Signer
  userRepository: UserRepository
  clock: Clock
  assertionTtlSeconds: number
  logger?: FastifyServerOptions['logger']
}

/** Собирает приложение из готовых зависимостей. Ничего не читает из env и с диска — это делает main.ts. */
export async function buildApp(deps: AppDependencies): Promise<FastifyInstance> {
  const app = Fastify({ logger: deps.logger ?? false })

  app.setValidatorCompiler(validatorCompiler)
  app.setSerializerCompiler(serializerCompiler)
  registerErrorHandling(app)

  const assertionService = new AssertionService({
    userRepository: deps.userRepository,
    signer: deps.signer,
    clock: deps.clock,
    ttlSeconds: deps.assertionTtlSeconds,
  })

  await app.register(signingRoutes, { signer: deps.signer })
  await app.register(assertionRoutes, { assertionService })

  return app
}
