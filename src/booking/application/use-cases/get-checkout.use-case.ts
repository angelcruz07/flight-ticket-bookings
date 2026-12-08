import { UnauthenticatedError } from '@/src/auth/entities/errors/auth.errors'
import type { IBookingsRepository } from '@/src/booking/application/repositories/bookings.repository.interface'
import type { ICurrentUserProvider } from '@/src/booking/application/services/current-user.interface'
import type { IPaymentGateway } from '@/src/booking/application/services/payment-gateway.interface'
import {
  BookingNotFoundError,
  HoldExpiredError,
  PaymentAlreadyCompletedError,
  PaymentCanceledError
} from '@/src/booking/entities/errors/booking.errors'

export type IGetCheckoutUseCase = ReturnType<typeof getCheckoutUseCase>

export interface Checkout {
  bookingId: string
  clientSecret: string
  amountCents: number
  currency: string
  seatLabel: string
  flightCode: string
  origin: string
  destination: string
  holdExpiresAt: Date | null
  serverNow: Date
  seatStatus: 'HELD' | 'PAYMENT_PENDING'
  passengerEmail: string | null
  askForEmail: boolean
}

export const getCheckoutUseCase =
  (currentUser: ICurrentUserProvider, bookings: IBookingsRepository, gateway: IPaymentGateway) =>
  async (bookingId: string): Promise<Checkout> => {
    const caller = await currentUser.getCaller()
    if (!caller) {
      throw new UnauthenticatedError()
    }
    const userId = caller.id

    const booking = await bookings.findForUser(bookingId, userId)
    if (!booking || booking.status !== 'PENDING') {
      throw new BookingNotFoundError()
    }

    // PAYMENT_PENDING has no timer, so reloading the page mid-payment still works.
    const seatStatus = booking.seatStatus
    const holdIsActive =
      seatStatus === 'PAYMENT_PENDING' ||
      (seatStatus === 'HELD' && booking.holdExpiresAt !== null && booking.holdExpiresAt.getTime() > booking.dbNow.getTime())
    if (!holdIsActive || (seatStatus !== 'HELD' && seatStatus !== 'PAYMENT_PENDING')) {
      throw new HoldExpiredError()
    }

    let clientSecret: string
    if (booking.payment) {
      const intent = await gateway.retrievePaymentIntent(booking.payment.paymentIntentId)
      // The webhook may not have settled the booking yet. A finished intent cannot open the form.
      if (intent.state === 'succeeded') throw new PaymentAlreadyCompletedError()
      if (intent.state === 'canceled') throw new PaymentCanceledError()
      clientSecret = intent.clientSecret
    } else {
      // The amount always comes from the stored booking, never from the client.
      const idempotencyKey = `booking:${booking.id}`
      const intent = await gateway.createPaymentIntent({
        amountCents: booking.amountCents,
        currency: booking.currency,
        idempotencyKey,
        metadata: { bookingId: booking.id, seatId: booking.seatId, userId }
      })
      await bookings.attachPayment({
        bookingId: booking.id,
        paymentIntentId: intent.id,
        idempotencyKey,
        amountCents: booking.amountCents
      })
      clientSecret = intent.clientSecret
    }

    return {
      bookingId: booking.id,
      clientSecret,
      amountCents: booking.amountCents,
      currency: booking.currency,
      seatLabel: booking.seatLabel,
      flightCode: booking.flightCode,
      origin: booking.origin,
      destination: booking.destination,
      holdExpiresAt: seatStatus === 'HELD' ? booking.holdExpiresAt : null,
      serverNow: booking.dbNow,
      seatStatus,
      passengerEmail: booking.passengerEmail,
      askForEmail: caller.isAnonymous
    }
  }
