import { APIError } from 'better-auth/api'
import { headers } from 'next/headers'
import { connection } from 'next/server'
import type {
  AuthResult,
  CurrentSession,
  IAuthenticationService
} from '@/src/auth/application/services/authentication.service.interface'
import { AuthenticationError, UserAlreadyExistsError } from '@/src/auth/entities/errors/auth.errors'
import type { User } from '@/src/auth/entities/models/user'
import type { BetterAuth } from '@/src/auth/infrastructure/better-auth/auth'

type BetterAuthUser = {
  id: string
  name: string
  email: string
  emailVerified: boolean
  isAnonymous?: boolean | null
  image?: string | null
  createdAt: Date
  updatedAt: Date
}

// Adapter: translates the IAuthenticationService port into Better Auth calls,
// and Better Auth errors into domain errors.
export class BetterAuthAuthenticationService implements IAuthenticationService {
  constructor(private readonly auth: BetterAuth) {}

  async signUp(input: { name: string; email: string; password: string }): Promise<AuthResult> {
    try {
      const result = await this.auth.api.signUpEmail({
        body: input,
        headers: await headers()
      })
      return { user: toUser(result.user) }
    } catch (error) {
      if (error instanceof APIError && error.body?.code === 'USER_ALREADY_EXISTS') {
        throw new UserAlreadyExistsError(undefined, { cause: error })
      }
      throw error
    }
  }

  async signIn(input: { email: string; password: string }): Promise<AuthResult> {
    try {
      const result = await this.auth.api.signInEmail({
        body: input,
        headers: await headers()
      })
      return { user: toUser(result.user) }
    } catch (error) {
      if (error instanceof APIError && error.status === 'UNAUTHORIZED') {
        throw new AuthenticationError(undefined, { cause: error })
      }
      throw error
    }
  }

  async signInAsGuest(): Promise<AuthResult> {
    const result = await this.auth.api.signInAnonymous({ headers: await headers() })
    if (!result) throw new Error('Could not start a guest session')
    return { user: toUser(result.user) }
  }

  async signOut(): Promise<void> {
    await this.auth.api.signOut({ headers: await headers() })
  }

  async getSession(): Promise<CurrentSession | null> {
    // Better Auth compares the session expiry with `new Date()`. `headers()` only
    // waits until the runtime stage, and partial prefetching still rejects the
    // current time there. `connection()` waits until the request.
    await connection()
    const result = await this.auth.api.getSession({ headers: await headers() })
    if (!result) return null

    return {
      session: {
        id: result.session.id,
        userId: result.session.userId,
        expiresAt: result.session.expiresAt
      },
      user: toUser(result.user)
    }
  }
}

function toUser(user: BetterAuthUser): User {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    emailVerified: user.emailVerified,
    isAnonymous: user.isAnonymous ?? false,
    image: user.image ?? null,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt
  }
}
