import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import { z } from 'zod'
import type { Ed25519Signer } from './signer.js'

const publicKeyResponseSchema = z.object({
  algorithm: z.literal('Ed25519'),
  publicKeyPem: z.string(),
  publicKeyRaw: z.string(),
})

export interface SigningRoutesOptions {
  signer: Ed25519Signer
}

export const signingRoutes: FastifyPluginAsyncZod<SigningRoutesOptions> = async (app, { signer }) => {
  app.get('/public-key', { schema: { response: { 200: publicKeyResponseSchema } } }, () => signer.getPublicKeyInfo())
}
