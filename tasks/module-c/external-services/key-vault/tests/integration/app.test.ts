import type { FastifyInstance } from 'fastify'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { buildApp } from '../../src/app.js'
import { Ed25519Signer } from '../../src/modules/signing/signer.js'
import { InMemoryUserRepository } from '../../src/modules/users/user.repository.js'
import { fixedClock, generateEd25519PrivateKey, testUsers, verifySignature } from '../support/fixtures.js'

describe('Key Vault HTTP API', () => {
  const privateKey = generateEd25519PrivateKey()
  let app: FastifyInstance

  beforeEach(async () => {
    app = await buildApp({
      signer: new Ed25519Signer(privateKey),
      userRepository: new InMemoryUserRepository(testUsers),
      clock: fixedClock('2026-01-01T00:00:00.000Z'),
      assertionTtlSeconds: 60,
    })
  })

  afterEach(() => app.close())

  it('GET /public-key returns the Ed25519 public key', async () => {
    const response = await app.inject({ method: 'GET', url: '/public-key' })

    expect(response.statusCode).toBe(200)
    expect(response.json()).toMatchObject({
      algorithm: 'Ed25519',
      publicKeyPem: expect.stringContaining('BEGIN PUBLIC KEY') as unknown,
      publicKeyRaw: expect.any(String) as unknown,
    })
  })

  it('POST /assert returns a signed assertion', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/assert',
      payload: { username: 'alice', pin: '1234', rpId: 'team42', challenge: 'ch_abc' },
    })

    expect(response.statusCode).toBe(200)
    const { assertion, signature } = response.json<{ assertion: string; signature: string }>()
    expect(verifySignature(privateKey, assertion, signature)).toBe(true)
  })

  it('POST /assert answers 401 for a wrong PIN', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/assert',
      payload: { username: 'alice', pin: '9999', rpId: 'team42', challenge: 'ch_abc' },
    })

    expect(response.statusCode).toBe(401)
    expect(response.json()).toEqual({ message: 'Invalid username or PIN' })
  })

  it('POST /assert answers 400 with field errors for an invalid body', async () => {
    const response = await app.inject({ method: 'POST', url: '/assert', payload: { username: 'alice' } })

    expect(response.statusCode).toBe(400)
    const body = response.json<{ message: string; errors: { path: string }[] }>()
    expect(body.message).toBe('Validation failed')
    expect(body.errors.map((error) => error.path)).toEqual(['body.pin', 'body.rpId', 'body.challenge'])
  })

  it('answers 404 for unknown routes', async () => {
    const response = await app.inject({ method: 'GET', url: '/nope' })

    expect(response.statusCode).toBe(404)
    expect(response.json()).toEqual({ message: 'Not Found' })
  })
})
