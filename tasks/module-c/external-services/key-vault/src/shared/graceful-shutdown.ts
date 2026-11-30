import type { FastifyInstance } from 'fastify'

export function closeOnSignals(app: FastifyInstance): void {
  for (const signal of ['SIGINT', 'SIGTERM'] as const) {
    process.once(signal, () => {
      app.log.info({ signal }, 'Shutting down')
      app.close().then(
        () => process.exit(0),
        (error: unknown) => {
          app.log.error(error, 'Failed to shut down gracefully')
          process.exit(1)
        },
      )
    })
  }
}
