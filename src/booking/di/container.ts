import { z } from 'zod'
import { authContainer } from '@/src/auth/di/container'
import { getSeatMapUseCase } from '@/src/booking/application/use-cases/get-seat-map.use-case'
import { holdSeatUseCase } from '@/src/booking/application/use-cases/hold-seat.use-case'
import { releaseHoldUseCase } from '@/src/booking/application/use-cases/release-hold.use-case'
import { PrismaSeatInventoryRepository } from '@/src/booking/infrastructure/repositories/seat-inventory.repository'
import { AuthCurrentUserProvider } from '@/src/booking/infrastructure/services/auth-current-user.provider'
import { getSeatMapController } from '@/src/booking/interface-adapters/controllers/get-seat-map.controller'
import { holdSeatController } from '@/src/booking/interface-adapters/controllers/hold-seat.controller'
import { releaseHoldController } from '@/src/booking/interface-adapters/controllers/release-hold.controller'
import { prisma } from '@/src/shared/infrastructure/database/prisma'

// Composition root for the booking context. Never cached: seat state must be fresh.
const { SEAT_HOLD_SECONDS: holdSeconds } = z
  .object({ SEAT_HOLD_SECONDS: z.coerce.number().int().positive().default(300) })
  .parse(process.env)

const currentUser = new AuthCurrentUserProvider(authContainer.authenticationService)
const seatInventory = new PrismaSeatInventoryRepository(prisma)

export const bookingContainer = {
  holdSeatController: holdSeatController(holdSeatUseCase(currentUser, seatInventory, { holdSeconds })),
  releaseHoldController: releaseHoldController(releaseHoldUseCase(currentUser, seatInventory)),
  getSeatMapController: getSeatMapController(getSeatMapUseCase(currentUser, seatInventory))
}
