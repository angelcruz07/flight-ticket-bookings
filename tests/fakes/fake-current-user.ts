import type { ICurrentUserProvider } from '@/src/booking/application/services/current-user.interface'

export class FakeCurrentUser implements ICurrentUserProvider {
  constructor(public userId: string | null = null) {}

  async getUserId(): Promise<string | null> {
    return this.userId
  }
}
