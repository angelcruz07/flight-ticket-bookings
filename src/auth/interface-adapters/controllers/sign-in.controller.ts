import { z } from 'zod'
import type { ISignInUseCase } from '@/src/auth/application/use-cases/sign-in.use-case'
import { signInInputSchema } from '@/src/auth/entities/models/user'
import { InputParseError } from '@/src/shared/entities/errors/common.errors'

export type ISignInController = ReturnType<typeof signInController>

export const signInController =
  (signInUseCase: ISignInUseCase) => async (input: Partial<z.input<typeof signInInputSchema>>) => {
    const parsed = signInInputSchema.safeParse(input)
    if (!parsed.success) {
      throw new InputParseError('Los datos para iniciar sesión no son válidos', z.flattenError(parsed.error).fieldErrors)
    }

    const { user } = await signInUseCase(parsed.data)

    return { userId: user.id }
  }
