/** Источник времени. В тестах подменяется, чтобы проверять сроки жизни без ожидания. */
export interface Clock {
  now(): Date
}

export const systemClock: Clock = {
  now: () => new Date(),
}
