import { z } from 'zod'

export const userSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.email(),
  emailVerified: z.boolean(),
  isAnonymous: z.boolean(),
  image: z.string().nullable(),
  createdAt: z.date(),
  updatedAt: z.date()
})

export type User = z.infer<typeof userSchema>

export const signUpInputSchema = z
  .object({
    name: z.string().trim().min(2).max(50),
    email: z.email(),
    password: z.string().min(8).max(128),
    confirmPassword: z.string()
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword']
  })

export type SignUpInput = z.infer<typeof signUpInputSchema>

export const signInInputSchema = z.object({
  email: z.email(),
  password: z.string().min(1)
})

export type SignInInput = z.infer<typeof signInInputSchema>
