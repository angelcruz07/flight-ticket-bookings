import type { IAuthenticationService } from '@/src/auth/application/services/authentication.service.interface'
import type { User } from '@/src/auth/entities/models/user'

export type ISignInUseCase = ReturnType<typeof signInUseCase>

export const signInUseCase =
  (authenticationService: IAuthenticationService) =>
  async (input: { email: string; password: string }): Promise<{ user: User }> => {
    return authenticationService.signIn(input)
  }
