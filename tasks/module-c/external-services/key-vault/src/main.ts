import { buildApp } from './app.js'
import { loadConfig } from './config/env.js'
import { loadOrCreatePrivateKey } from './modules/signing/key-store.js'
import { Ed25519Signer } from './modules/signing/signer.js'
import { InMemoryUserRepository, loadUsersFromFile } from './modules/users/user.repository.js'
import { systemClock } from './shared/clock.js'
import { closeOnSignals } from './shared/graceful-shutdown.js'

const config = loadConfig()

const app = await buildApp({
  signer: new Ed25519Signer(await loadOrCreatePrivateKey(config.keysDir)),
  userRepository: new InMemoryUserRepository(await loadUsersFromFile(config.usersFile)),
  clock: systemClock,
  assertionTtlSeconds: config.assertionTtlSeconds,
  logger: { level: config.logLevel },
})

closeOnSignals(app)
await app.listen({ host: config.host, port: config.port })
