import type { IAuthenticationService } from '@/src/auth/application/services/authentication.service.interface'
import type { ICurrentUserProvider } from '@/src/booking/application/services/current-user.interface'

// Adapter: the booking context learns who is calling through the auth context port.
export class AuthCurrentUserProvider implements ICurrentUserProvider {
  constructor(private readonly authenticationService: IAuthenticationService) {}

  async getUserId(): Promise<string | null> {
    const current = await this.authenticationService.getSession()
    return current?.user.id ?? null
  }

  async ensureUserId(): Promise<string> {
    const existing = await this.getUserId()
    if (existing) return existing

    const { user } = await this.authenticationService.signInAsGuest()
    return user.id
  }
}
