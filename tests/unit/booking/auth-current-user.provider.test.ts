import { describe, expect, test } from 'bun:test'
import type { IAuthenticationService } from '@/src/auth/application/services/authentication.service.interface'
import { AuthCurrentUserProvider } from '@/src/booking/infrastructure/services/auth-current-user.provider'

const unused = async () => {
  throw new Error('not used')
}

const authWith = (session: Awaited<ReturnType<IAuthenticationService['getSession']>>): IAuthenticationService => ({
  signUp: unused,
  signIn: unused,
  signOut: unused,
  getSession: async () => session
})

describe('AuthCurrentUserProvider', () => {
  test('returns the session user id', async () => {
    const auth = authWith({
      session: { id: 's', userId: 'user-1', expiresAt: new Date() },
      user: {
        id: 'user-1',
        name: 'Ada',
        email: 'ada@example.com',
        emailVerified: true,
        image: null,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    })

    expect(await new AuthCurrentUserProvider(auth).getUserId()).toBe('user-1')
  })

  test('returns null when there is no session', async () => {
    expect(await new AuthCurrentUserProvider(authWith(null)).getUserId()).toBeNull()
  })
})
