import type { IUsersRepository } from '@/src/auth/application/repositories/users.repository.interface'
import type { User } from '@/src/auth/entities/models/user'
import type { PrismaClient, User as PrismaUser } from '@/src/generated/prisma/client'

function toUser(user: PrismaUser): User {
  return { ...user, isAnonymous: user.isAnonymous ?? false }
}

// Adapter: implements the IUsersRepository port with Prisma.
export class PrismaUsersRepository implements IUsersRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async getUser(id: string): Promise<User | undefined> {
    const user = await this.prisma.user.findUnique({ where: { id } })
    return user ? toUser(user) : undefined
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const user = await this.prisma.user.findUnique({ where: { email } })
    return user ? toUser(user) : undefined
  }
}
