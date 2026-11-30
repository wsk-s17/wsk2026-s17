import { z } from 'zod'

const envSchema = z.object({
  HOST: z.string().default('0.0.0.0'),
  PORT: z.coerce.number().int().positive().default(4000),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  ASSERTION_TTL_SECONDS: z.coerce.number().int().positive().default(60),
  KEYS_DIR: z.string().default('keys'),
  USERS_FILE: z.string().default('data/users.json'),
})

export interface Config {
  host: string
  port: number
  logLevel: string
  assertionTtlSeconds: number
  keysDir: string
  usersFile: string
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const result = envSchema.safeParse(env)
  if (!result.success) {
    throw new Error(`Invalid environment variables:\n${z.prettifyError(result.error)}`)
  }

  const vars = result.data
  return {
    host: vars.HOST,
    port: vars.PORT,
    logLevel: vars.LOG_LEVEL,
    assertionTtlSeconds: vars.ASSERTION_TTL_SECONDS,
    keysDir: vars.KEYS_DIR,
    usersFile: vars.USERS_FILE,
  }
}
