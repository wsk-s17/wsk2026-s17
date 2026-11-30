import { z } from 'zod'

export const vaultUserSchema = z.object({
  id: z.string().min(1),
  username: z.string().min(1),
  pin: z.string().min(1),
})

export type VaultUser = z.infer<typeof vaultUserSchema>
