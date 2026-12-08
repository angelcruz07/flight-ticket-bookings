import { z } from 'zod'
import { authContainer } from '@/src/auth/di/container'
import type { IPaymentGateway } from '@/src/booking/application/services/payment-gateway.interface'
import { deliverBookingPassUseCase, deliverTicketUseCase } from '@/src/booking/application/use-cases/deliver-ticket.use-case'
import { savePassengerEmailUseCase } from '@/src/booking/application/use-cases/save-passenger-email.use-case'
import { sendBoardingPassUseCase } from '@/src/booking/application/use-cases/send-boarding-pass.use-case'
import { getCheckoutUseCase } from '@/src/booking/application/use-cases/get-checkout.use-case'
import { getTicketPdfUseCase } from '@/src/booking/application/use-cases/get-ticket-pdf.use-case'
import { getBookingStatusUseCase } from '@/src/booking/application/use-cases/get-booking-status.use-case'
import { getSeatMapUseCase } from '@/src/booking/application/use-cases/get-seat-map.use-case'
import { handlePaymentWebhookUseCase } from '@/src/booking/application/use-cases/handle-payment-webhook.use-case'
import { holdSeatUseCase } from '@/src/booking/application/use-cases/hold-seat.use-case'
import { releaseHoldUseCase } from '@/src/booking/application/use-cases/release-hold.use-case'
import { revertPaymentUseCase } from '@/src/booking/application/use-cases/revert-payment.use-case'
import { startPaymentUseCase } from '@/src/booking/application/use-cases/start-payment.use-case'
import { createTicketMailer } from '@/src/booking/infrastructure/tickets/create-ticket-mailer'
import { PdfTicketDocument } from '@/src/booking/infrastructure/tickets/pdf-ticket-document'
import { PrismaBookingsRepository } from '@/src/booking/infrastructure/repositories/bookings.repository'
import { PrismaSeatInventoryRepository } from '@/src/booking/infrastructure/repositories/seat-inventory.repository'
import { PrismaTicketsRepository } from '@/src/booking/infrastructure/repositories/tickets.repository'
import { createStripePaymentGateway } from '@/src/booking/infrastructure/stripe/stripe-payment-gateway'
import { AuthCurrentUserProvider } from '@/src/booking/infrastructure/services/auth-current-user.provider'
import { getBookingStatusController } from '@/src/booking/interface-adapters/controllers/get-booking-status.controller'
import { getCheckoutController } from '@/src/booking/interface-adapters/controllers/get-checkout.controller'
import { getTicketPdfController } from '@/src/booking/interface-adapters/controllers/get-ticket-pdf.controller'
import { savePassengerEmailController } from '@/src/booking/interface-adapters/controllers/save-passenger-email.controller'
import { sendBoardingPassController } from '@/src/booking/interface-adapters/controllers/send-boarding-pass.controller'
import { getSeatMapController } from '@/src/booking/interface-adapters/controllers/get-seat-map.controller'
import { holdSeatController } from '@/src/booking/interface-adapters/controllers/hold-seat.controller'
import { paymentWebhookController } from '@/src/booking/interface-adapters/controllers/payment-webhook.controller'
import { releaseHoldController } from '@/src/booking/interface-adapters/controllers/release-hold.controller'
import { revertPaymentController } from '@/src/booking/interface-adapters/controllers/revert-payment.controller'
import { startPaymentController } from '@/src/booking/interface-adapters/controllers/start-payment.controller'
import { prisma } from '@/src/shared/infrastructure/database/prisma'

// Composition root for the booking context. Never cached: seat state must be fresh.
const { SEAT_HOLD_SECONDS: holdSeconds } = z
  .object({ SEAT_HOLD_SECONDS: z.coerce.number().int().positive().default(300) })
  .parse(process.env)

const currentUser = new AuthCurrentUserProvider(authContainer.authenticationService)
const seatInventory = new PrismaSeatInventoryRepository(prisma)
const bookings = new PrismaBookingsRepository(prisma)
const tickets = new PrismaTicketsRepository(prisma)
const ticketDocument = new PdfTicketDocument()
const ticketMailer = createTicketMailer(process.env)
if (!ticketMailer.configured) {
  console.warn('Boarding pass email is off. Set RESEND_API_KEY or SMTP_HOST.')
}
const deliverTicket = deliverTicketUseCase(tickets, ticketDocument, ticketMailer)
const deliverBooking = deliverBookingPassUseCase(tickets, ticketDocument, ticketMailer)

// Stripe is configured on first payment use, not at import time, so holds and the
// seat map keep working (and the app builds) without Stripe keys.
let stripeGateway: IPaymentGateway | undefined
function getStripeGateway(): IPaymentGateway {
  if (!stripeGateway) {
    const { STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET } = z
      .object({ STRIPE_SECRET_KEY: z.string().min(1), STRIPE_WEBHOOK_SECRET: z.string().min(1).optional() })
      .parse(process.env)
    stripeGateway = createStripePaymentGateway(STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET)
  }
  return stripeGateway
}

const paymentGateway: IPaymentGateway = {
  createPaymentIntent: (input) => getStripeGateway().createPaymentIntent(input),
  retrievePaymentIntent: (paymentIntentId) => getStripeGateway().retrievePaymentIntent(paymentIntentId),
  parseWebhookEvent: async (rawBody, signature) => getStripeGateway().parseWebhookEvent(rawBody, signature)
}

export const bookingContainer = {
  holdSeatController: holdSeatController(holdSeatUseCase(currentUser, seatInventory, { holdSeconds })),
  releaseHoldController: releaseHoldController(releaseHoldUseCase(currentUser, seatInventory)),
  getSeatMapController: getSeatMapController(getSeatMapUseCase(currentUser, seatInventory)),
  getCheckoutController: getCheckoutController(getCheckoutUseCase(currentUser, bookings, paymentGateway)),
  startPaymentController: startPaymentController(startPaymentUseCase(currentUser, seatInventory, bookings)),
  savePassengerEmailController: savePassengerEmailController(savePassengerEmailUseCase(currentUser, bookings)),
  sendBoardingPassController: sendBoardingPassController(sendBoardingPassUseCase(currentUser, bookings, deliverBooking)),
  revertPaymentController: revertPaymentController(revertPaymentUseCase(currentUser, seatInventory)),
  getBookingStatusController: getBookingStatusController(getBookingStatusUseCase(currentUser, bookings)),
  getTicketPdfController: getTicketPdfController(getTicketPdfUseCase(currentUser, tickets, ticketDocument)),
  paymentWebhookController: paymentWebhookController(handlePaymentWebhookUseCase(paymentGateway, bookings, deliverTicket))
}
