'use server'

import { bookingContainer } from '@/src/booking/di/container'
import type { ActionResult } from '@/src/booking/interface-adapters/action-result'
import type { BookingStatusDTO } from '@/src/booking/interface-adapters/controllers/get-booking-status.controller'

// Thin wrappers: authorization and rules live behind the container.
export async function startPaymentAction(bookingId: string): Promise<ActionResult<null>> {
  return bookingContainer.startPaymentController({ bookingId })
}

export async function savePassengerEmailAction(bookingId: string, email: string): Promise<ActionResult<null>> {
  return bookingContainer.savePassengerEmailController({ bookingId, email })
}

export async function sendBoardingPassAction(
  bookingId: string,
  email: string
): Promise<ActionResult<{ emailed: boolean }>> {
  return bookingContainer.sendBoardingPassController({ bookingId, email })
}

export async function revertPaymentAction(bookingId: string): Promise<ActionResult<{ reverted: boolean }>> {
  return bookingContainer.revertPaymentController({ bookingId })
}

export async function getBookingStatusAction(bookingId: string): Promise<ActionResult<BookingStatusDTO>> {
  return bookingContainer.getBookingStatusController({ bookingId })
}
