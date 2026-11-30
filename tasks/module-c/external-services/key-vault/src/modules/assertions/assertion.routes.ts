import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import { assertRequestSchema, assertResponseSchema } from './assertion.schemas.js'
import type { AssertionService } from './assertion.service.js'

export interface AssertionRoutesOptions {
  assertionService: AssertionService
}

export const assertionRoutes: FastifyPluginAsyncZod<AssertionRoutesOptions> = async (app, { assertionService }) => {
  app.post('/assert', { schema: { body: assertRequestSchema, response: { 200: assertResponseSchema } } }, (request) =>
    assertionService.createAssertion(request.body),
  )
}
