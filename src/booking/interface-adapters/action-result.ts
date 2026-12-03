import { UnauthenticatedError } from '@/src/auth/entities/errors/auth.errors'
import {
  ActiveHoldExistsError,
  BookingNotFoundError,
  HoldExpiredError,
  HoldNotReleasableError,
  SeatUnavailableError
} from '@/src/booking/entities/errors/booking.errors'

export type ActionFailureCode =
  | 'UNAUTHENTICATED'
  | 'SEAT_UNAVAILABLE'
  | 'ACTIVE_HOLD_EXISTS'
  | 'HOLD_NOT_RELEASABLE'
  | 'HOLD_EXPIRED'
  | 'BOOKING_NOT_FOUND'
  | 'INVALID_INPUT'

// Domain failures travel as plain results so clients never retry them like network errors.
export type ActionResult<T> = { ok: true; data: T } | { ok: false; code: ActionFailureCode }

export const success = <T>(data: T): ActionResult<T> => ({ ok: true, data })

export const failure = (code: ActionFailureCode): ActionResult<never> => ({ ok: false, code })

// Maps known domain errors to a failure; unexpected errors are rethrown.
export function toFailure(error: unknown): ActionResult<never> {
  if (error instanceof UnauthenticatedError) return failure('UNAUTHENTICATED')
  if (error instanceof SeatUnavailableError) return failure('SEAT_UNAVAILABLE')
  if (error instanceof ActiveHoldExistsError) return failure('ACTIVE_HOLD_EXISTS')
  if (error instanceof HoldNotReleasableError) return failure('HOLD_NOT_RELEASABLE')
  if (error instanceof HoldExpiredError) return failure('HOLD_EXPIRED')
  if (error instanceof BookingNotFoundError) return failure('BOOKING_NOT_FOUND')
  throw error
}
