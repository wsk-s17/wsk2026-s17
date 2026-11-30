import { createPrivateKey, generateKeyPairSync, type KeyObject } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

/**
 * Загружает приватный ключ из `<keysDir>/private.pem` или создаёт новый.
 * Ключ должен переживать перезапуски, иначе участники будут проверять подписи старым публичным ключом.
 */
export async function loadOrCreatePrivateKey(keysDir: string): Promise<KeyObject> {
  const keyPath = join(keysDir, 'private.pem')

  try {
    return createPrivateKey(await readFile(keyPath, 'utf8'))
  } catch (error) {
    if (!isFileNotFound(error)) {
      throw error
    }
  }

  const { privateKey } = generateKeyPairSync('ed25519')
  await mkdir(keysDir, { recursive: true })
  await writeFile(keyPath, privateKey.export({ type: 'pkcs8', format: 'pem' }), { mode: 0o600 })

  return privateKey
}

function isFileNotFound(error: unknown): boolean {
  return error instanceof Error && 'code' in error && error.code === 'ENOENT'
}
