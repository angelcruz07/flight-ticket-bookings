import type { User } from '@/src/auth/entities/models/user'

// Port: read access to users. Writes go through the authentication service,
// because Better Auth owns user/account creation (password hashing, etc.).
export interface IUsersRepository {
  getUser(id: string): Promise<User | undefined>
  getUserByEmail(email: string): Promise<User | undefined>
}
