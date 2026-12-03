import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@/src/generated/prisma/client'

// Integration tests run against a dedicated database so they can truncate
// tables freely. Apply migrations first: DATABASE_URL=<test url> bun x prisma migrate deploy
export const TEST_DATABASE_URL = process.env.DATABASE_URL_TEST

export const hasTestDatabase = Boolean(TEST_DATABASE_URL)

export function createTestPrisma(): PrismaClient {
  if (!TEST_DATABASE_URL) {
    throw new Error('DATABASE_URL_TEST is not set')
  }
  const adapter = new PrismaPg({ connectionString: TEST_DATABASE_URL })
  return new PrismaClient({ adapter })
}

export async function truncateAll(prisma: PrismaClient): Promise<void> {
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "webhook_event", "payment", "booking", "seat", "flight", "session", "account", "verification", "user" RESTART IDENTITY CASCADE'
  )
}
