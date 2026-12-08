import { z } from 'zod'
import type { ISignUpUseCase } from '@/src/auth/application/use-cases/sign-up.use-case'
import { signUpInputSchema } from '@/src/auth/entities/models/user'
import { InputParseError } from '@/src/shared/entities/errors/common.errors'

export type ISignUpController = ReturnType<typeof signUpController>

// Controller: validates untrusted input and shapes the output for the UI.
export const signUpController =
  (signUpUseCase: ISignUpUseCase) => async (input: Partial<z.input<typeof signUpInputSchema>>) => {
    const parsed = signUpInputSchema.safeParse(input)
    if (!parsed.success) {
      throw new InputParseError('Los datos de registro no son válidos', z.flattenError(parsed.error).fieldErrors)
    }

    const { name, email, password } = parsed.data
    const { user } = await signUpUseCase({ name, email, password })

    return { userId: user.id }
  }
