import { createHash, timingSafeEqual } from 'node:crypto'
import type { Clock } from '../../shared/clock.js'
import { UnauthorizedError } from '../../shared/errors.js'
import type { Signer } from '../signing/signer.js'
import type { UserRepository } from '../users/user.repository.js'
import type { AssertRequest, AssertResponse } from './assertion.schemas.js'

/** То, что лежит внутри assertion после декодирования base64url. */
export interface AssertionPayload {
  sub: string
  username: string
  rpId: string
  challenge: string
  iat: number
  exp: number
}

export interface AssertionServiceDeps {
  userRepository: UserRepository
  signer: Signer
  clock: Clock
  ttlSeconds: number
}

export class AssertionService {
  constructor(private readonly deps: AssertionServiceDeps) {}

  async createAssertion(request: AssertRequest): Promise<AssertResponse> {
    const user = await this.deps.userRepository.findByUsername(request.username)
    if (!user || !pinMatches(user.pin, request.pin)) {
      throw new UnauthorizedError('Invalid username or PIN')
    }

    const issuedAt = Math.floor(this.deps.clock.now().getTime() / 1000)
    const payload: AssertionPayload = {
      sub: user.id,
      username: user.username,
      rpId: request.rpId,
      challenge: request.challenge,
      iat: issuedAt,
      exp: issuedAt + this.deps.ttlSeconds,
    }

    // Подписывается именно строка assertion, а не JSON внутри неё
    const assertion = Buffer.from(JSON.stringify(payload)).toString('base64url')
    return { assertion, signature: this.deps.signer.sign(assertion) }
  }
}

/** Сравнение за постоянное время: по времени ответа нельзя подобрать PIN. */
function pinMatches(expected: string, actual: string): boolean {
  const hash = (value: string) => createHash('sha256').update(value).digest()
  return timingSafeEqual(hash(expected), hash(actual))
}
