import { describe, expect, it } from 'vitest'
import { AssertionService } from '../../src/modules/assertions/assertion.service.js'
import { Ed25519Signer } from '../../src/modules/signing/signer.js'
import { InMemoryUserRepository } from '../../src/modules/users/user.repository.js'
import { UnauthorizedError } from '../../src/shared/errors.js'
import {
  decodeAssertion,
  fixedClock,
  generateEd25519PrivateKey,
  testUsers,
  verifySignature,
} from '../support/fixtures.js'

const NOW = '2026-01-01T00:00:00.000Z'
const NOW_SECONDS = Date.parse(NOW) / 1000

function createService() {
  const privateKey = generateEd25519PrivateKey()
  const service = new AssertionService({
    userRepository: new InMemoryUserRepository(testUsers),
    signer: new Ed25519Signer(privateKey),
    clock: fixedClock(NOW),
    ttlSeconds: 60,
  })
  return { service, privateKey }
}

const validRequest = { username: 'alice', pin: '1234', rpId: 'team42', challenge: 'ch_abc' }

describe('AssertionService.createAssertion', () => {
  it('builds a payload with user, rpId, challenge and lifetime', async () => {
    const { service } = createService()

    const { assertion } = await service.createAssertion(validRequest)

    expect(decodeAssertion(assertion)).toEqual({
      sub: 'kv_u_001',
      username: 'alice',
      rpId: 'team42',
      challenge: 'ch_abc',
      iat: NOW_SECONDS,
      exp: NOW_SECONDS + 60,
    })
  })

  it('signs the assertion string itself', async () => {
    const { service, privateKey } = createService()

    const { assertion, signature } = await service.createAssertion(validRequest)

    expect(verifySignature(privateKey, assertion, signature)).toBe(true)
  })

  it('rejects a wrong PIN', async () => {
    const { service } = createService()

    await expect(service.createAssertion({ ...validRequest, pin: '0000' })).rejects.toThrow(
      new UnauthorizedError('Invalid username or PIN'),
    )
  })

  it('rejects an unknown user with the same message as a wrong PIN', async () => {
    const { service } = createService()

    await expect(service.createAssertion({ ...validRequest, username: 'mallory' })).rejects.toThrow(
      new UnauthorizedError('Invalid username or PIN'),
    )
  })
})
