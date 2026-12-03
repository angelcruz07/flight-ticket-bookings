import { getFlightUseCase } from '@/src/flights/application/use-cases/get-flight.use-case'
import { listFlightsUseCase } from '@/src/flights/application/use-cases/list-flights.use-case'
import { PrismaFlightsRepository } from '@/src/flights/infrastructure/repositories/flights.repository'
import { getFlightController } from '@/src/flights/interface-adapters/controllers/get-flight.controller'
import { listFlightsController } from '@/src/flights/interface-adapters/controllers/list-flights.controller'
import { prisma } from '@/src/shared/infrastructure/database/prisma'

// Composition root for the flights context.
const flightsRepository = new PrismaFlightsRepository(prisma)

export const flightsContainer = {
  listFlightsController: listFlightsController(listFlightsUseCase(flightsRepository)),
  getFlightController: getFlightController(getFlightUseCase(flightsRepository))
}
