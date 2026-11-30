import { readFile } from 'node:fs/promises'
import { z } from 'zod'
import { vaultUserSchema, type VaultUser } from './user.js'

export interface UserRepository {
  findByUsername(username: string): Promise<VaultUser | undefined>
}

/** Key Vault работает без базы: все пользователи живут в памяти. */
export class InMemoryUserRepository implements UserRepository {
  private readonly usersByUsername: Map<string, VaultUser>

  constructor(users: VaultUser[]) {
    this.usersByUsername = new Map(users.map((user) => [user.username, user]))
  }

  findByUsername(username: string): Promise<VaultUser | undefined> {
    return Promise.resolve(this.usersByUsername.get(username))
  }
}

export async function loadUsersFromFile(path: string): Promise<VaultUser[]> {
  const json: unknown = JSON.parse(await readFile(path, 'utf8'))
  return z.array(vaultUserSchema).parse(json)
}
