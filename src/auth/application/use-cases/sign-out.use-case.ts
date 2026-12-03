import type { IAuthenticationService } from '@/src/auth/application/services/authentication.service.interface'
import { UnauthenticatedError } from '@/src/auth/entities/errors/auth.errors'

export type ISignOutUseCase = ReturnType<typeof signOutUseCase>

export const signOutUseCase =
  (authenticationService: IAuthenticationService) => async (): Promise<void> => {
    const current = await authenticationService.getSession()
    if (!current) {
      throw new UnauthenticatedError()
    }

    await authenticationService.signOut()
  }
