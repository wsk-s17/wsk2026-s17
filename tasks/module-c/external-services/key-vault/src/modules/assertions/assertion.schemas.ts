import { z } from 'zod'

export const assertRequestSchema = z.object({
  username: z.string().min(1),
  pin: z.string().min(1),
  rpId: z.string().min(1).max(64),
  challenge: z.string().min(1).max(256),
})

export type AssertRequest = z.infer<typeof assertRequestSchema>

export const assertResponseSchema = z.object({
  assertion: z.string(),
  signature: z.string(),
})

export type AssertResponse = z.infer<typeof assertResponseSchema>
