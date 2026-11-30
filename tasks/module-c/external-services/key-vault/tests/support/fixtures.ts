import { createPublicKey, generateKeyPairSync, verify, type KeyObject } from 'node:crypto'
import type { Clock } from '../../src/shared/clock.js'
import type { VaultUser } from '../../src/modules/users/user.js'

export const testUsers: VaultUser[] = [
  { id: 'kv_u_001', username: 'alice', pin: '1234' },
  { id: 'kv_u_002', username: 'bob', pin: '5678' },
]

export function generateEd25519PrivateKey(): KeyObject {
  return generateKeyPairSync('ed25519').privateKey
}

export function fixedClock(isoDate: string): Clock {
  const date = new Date(isoDate)
  return { now: () => date }
}

export function verifySignature(privateKey: KeyObject, data: string, signature: string): boolean {
  return verify(null, Buffer.from(data), createPublicKey(privateKey), Buffer.from(signature, 'base64url'))
}

export function decodeAssertion(assertion: string): unknown {
  return JSON.parse(Buffer.from(assertion, 'base64url').toString('utf8'))
}
