import { signInUseCase } from '@/src/auth/application/use-cases/sign-in.use-case'
import { signOutUseCase } from '@/src/auth/application/use-cases/sign-out.use-case'
import { signUpUseCase } from '@/src/auth/application/use-cases/sign-up.use-case'
import { auth } from '@/src/auth/infrastructure/better-auth/auth'
import { PrismaUsersRepository } from '@/src/auth/infrastructure/repositories/users.repository'
import { BetterAuthAuthenticationService } from '@/src/auth/infrastructure/services/authentication.service'
import { signInController } from '@/src/auth/interface-adapters/controllers/sign-in.controller'
import { signOutController } from '@/src/auth/interface-adapters/controllers/sign-out.controller'
import { signUpController } from '@/src/auth/interface-adapters/controllers/sign-up.controller'
import { prisma } from '@/src/shared/infrastructure/database/prisma'

// Composition root: the only place where ports are bound to concrete adapters.
// Swap an adapter here (e.g. an in-memory repository for tests) without
// touching use cases or controllers.
const usersRepository = new PrismaUsersRepository(prisma)
const authenticationService = new BetterAuthAuthenticationService(auth)

export const authContainer = {
  signUpController: signUpController(signUpUseCase(usersRepository, authenticationService)),
  signInController: signInController(signInUseCase(authenticationService)),
  signOutController: signOutController(signOutUseCase(authenticationService)),
  authenticationService
}
