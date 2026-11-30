import { createPublicKey, sign, type KeyObject } from 'node:crypto'

export interface Signer {
  /** Подписывает строку и возвращает подпись в base64url. */
  sign(data: string): string
}

export interface PublicKeyInfo {
  algorithm: 'Ed25519'
  /** Публичный ключ в PEM (SPKI). */
  publicKeyPem: string
  /** Сырые 32 байта публичного ключа в base64 — для PHP sodium. */
  publicKeyRaw: string
}

export class Ed25519Signer implements Signer {
  private readonly privateKey: KeyObject
  private readonly publicKey: KeyObject

  constructor(privateKey: KeyObject) {
    if (privateKey.asymmetricKeyType !== 'ed25519') {
      throw new Error(`Expected an Ed25519 private key, got ${privateKey.asymmetricKeyType}`)
    }
    this.privateKey = privateKey
    this.publicKey = createPublicKey(privateKey)
  }

  sign(data: string): string {
    return sign(null, Buffer.from(data), this.privateKey).toString('base64url')
  }

  getPublicKeyInfo(): PublicKeyInfo {
    const { x } = this.publicKey.export({ format: 'jwk' })
    if (!x) {
      throw new Error('Ed25519 public key has no "x" component')
    }

    return {
      algorithm: 'Ed25519',
      publicKeyPem: this.publicKey.export({ type: 'spki', format: 'pem' }).toString(),
      publicKeyRaw: Buffer.from(x, 'base64url').toString('base64'),
    }
  }
}
