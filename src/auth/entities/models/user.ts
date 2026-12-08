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
    name: z
      .string()
      .trim()
      .min(2, { message: 'El nombre debe tener al menos 2 caracteres' })
      .max(50, { message: 'El nombre no puede superar 50 caracteres' }),
    email: z.email({ message: 'Introduce un correo válido' }),
    password: z
      .string()
      .min(8, { message: 'La contraseña debe tener al menos 8 caracteres' })
      .max(128, { message: 'La contraseña no puede superar 128 caracteres' }),
    confirmPassword: z.string()
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Las contraseñas no coinciden',
    path: ['confirmPassword']
  })

export type SignUpInput = z.infer<typeof signUpInputSchema>

export const signInInputSchema = z.object({
  email: z.email({ message: 'Introduce un correo válido' }),
  password: z.string().min(1, { message: 'Introduce tu contraseña' })
})

export type SignInInput = z.infer<typeof signInInputSchema>
