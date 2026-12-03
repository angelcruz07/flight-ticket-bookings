import type { IUsersRepository } from '@/src/auth/application/repositories/users.repository.interface'
import type { IAuthenticationService } from '@/src/auth/application/services/authentication.service.interface'
import { UserAlreadyExistsError } from '@/src/auth/entities/errors/auth.errors'
import type { User } from '@/src/auth/entities/models/user'

export type ISignUpUseCase = ReturnType<typeof signUpUseCase>

export const signUpUseCase =
  (usersRepository: IUsersRepository, authenticationService: IAuthenticationService) =>
  async (input: { name: string; email: string; password: string }): Promise<{ user: User }> => {
    const existingUser = await usersRepository.getUserByEmail(input.email)
    if (existingUser) {
      throw new UserAlreadyExistsError()
    }

    return authenticationService.signUp(input)
  }
