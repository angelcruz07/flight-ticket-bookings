import type { ISignOutUseCase } from '@/src/auth/application/use-cases/sign-out.use-case'

export type ISignOutController = ReturnType<typeof signOutController>

export const signOutController = (signOutUseCase: ISignOutUseCase) => async () => {
  await signOutUseCase()
}
