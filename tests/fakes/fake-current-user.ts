import type { ICurrentUserProvider } from '@/src/booking/application/services/current-user.interface'

export class FakeCurrentUser implements ICurrentUserProvider {
  guestsCreated = 0

  constructor(public userId: string | null = null) {}

  async getUserId(): Promise<string | null> {
    return this.userId
  }

  // Mirrors the real provider: no session creates a guest and keeps it as the session.
  async ensureUserId(): Promise<string> {
    if (!this.userId) {
      this.guestsCreated += 1
      this.userId = `guest-${this.guestsCreated}`
    }
    return this.userId
  }
}
