import { createPublicKey, generateKeyPairSync, verify } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { Ed25519Signer } from '../../src/modules/signing/signer.js'
import { generateEd25519PrivateKey } from '../support/fixtures.js'

describe('Ed25519Signer', () => {
  it('exposes a raw public key that verifies its signatures', () => {
    const signer = new Ed25519Signer(generateEd25519PrivateKey())
    const { publicKeyRaw } = signer.getPublicKeyInfo()

    // Так ключ использует PHP sodium: 32 сырых байта
    const rawBytes = Buffer.from(publicKeyRaw, 'base64')
    expect(rawBytes).toHaveLength(32)

    const publicKey = createPublicKey({
      key: { kty: 'OKP', crv: 'Ed25519', x: rawBytes.toString('base64url') },
      format: 'jwk',
    })
    const signature = signer.sign('hello')

    expect(verify(null, Buffer.from('hello'), publicKey, Buffer.from(signature, 'base64url'))).toBe(true)
  })

  it('exposes the same key as PEM', () => {
    const privateKey = generateEd25519PrivateKey()
    const { publicKeyPem } = new Ed25519Signer(privateKey).getPublicKeyInfo()

    expect(createPublicKey(publicKeyPem).equals(createPublicKey(privateKey))).toBe(true)
  })

  it('refuses keys of other types', () => {
    const { privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' })

    expect(() => new Ed25519Signer(privateKey)).toThrow('Expected an Ed25519 private key')
  })
})
