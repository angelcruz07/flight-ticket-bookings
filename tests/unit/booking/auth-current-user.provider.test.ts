import { describe, expect, test } from 'bun:test'
import type { IAuthenticationService } from '@/src/auth/application/services/authentication.service.interface'
import type { User } from '@/src/auth/entities/models/user'
import { AuthCurrentUserProvider } from '@/src/booking/infrastructure/services/auth-current-user.provider'

const unused = async () => {
  throw new Error('not used')
}

const makeUser = (overrides: Partial<User> = {}): User => ({
  id: 'user-1',
  name: 'Ada',
  email: 'ada@example.com',
  emailVerified: true,
  isAnonymous: false,
  image: null,
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides
})

function authWith(
  session: Awaited<ReturnType<IAuthenticationService['getSession']>>,
  guest: User = makeUser({ id: 'guest-1', isAnonymous: true })
) {
  let guestSignIns = 0
  const service: IAuthenticationService = {
    signUp: unused,
    signIn: unused,
    signOut: unused,
    getSession: async () => session,
    signInAsGuest: async () => {
      guestSignIns += 1
      return { user: guest }
    }
  }
  return { service, guestSignIns: () => guestSignIns }
}

describe('AuthCurrentUserProvider', () => {
  const session = { id: 's', userId: 'user-1', expiresAt: new Date() }

  test('returns the session user id', async () => {
    const { service } = authWith({ session, user: makeUser() })

    expect(await new AuthCurrentUserProvider(service).getUserId()).toBe('user-1')
  })

  test('returns null when there is no session and never creates a guest', async () => {
    const { service, guestSignIns } = authWith(null)

    expect(await new AuthCurrentUserProvider(service).getUserId()).toBeNull()
    expect(guestSignIns()).toBe(0)
  })

  test('ensureUserId returns the session user id without creating a guest', async () => {
    const { service, guestSignIns } = authWith({ session, user: makeUser() })

    expect(await new AuthCurrentUserProvider(service).ensureUserId()).toBe('user-1')
    expect(guestSignIns()).toBe(0)
  })

  test('ensureUserId signs in as a guest when there is no session', async () => {
    const { service, guestSignIns } = authWith(null)

    expect(await new AuthCurrentUserProvider(service).ensureUserId()).toBe('guest-1')
    expect(guestSignIns()).toBe(1)
  })
})
