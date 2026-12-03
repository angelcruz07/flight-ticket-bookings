import type { Session } from '@/src/auth/entities/models/session'
import type { User } from '@/src/auth/entities/models/user'

export type AuthResult = { user: User }

export type CurrentSession = { session: Session; user: User }

// Port: the application only knows this contract, never Better Auth itself.
export interface IAuthenticationService {
  signUp(input: { name: string; email: string; password: string }): Promise<AuthResult>
  signIn(input: { email: string; password: string }): Promise<AuthResult>
  // Creates an anonymous user and starts a session for it (guest booking).
  signInAsGuest(): Promise<AuthResult>
  signOut(): Promise<void>
  getSession(): Promise<CurrentSession | null>
}
