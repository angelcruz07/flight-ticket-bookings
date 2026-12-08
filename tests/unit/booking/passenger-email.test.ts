import { describe, expect, test } from 'bun:test'
import { savePassengerEmailUseCase } from '@/src/booking/application/use-cases/save-passenger-email.use-case'
import { BookingNotFoundError } from '@/src/booking/entities/errors/booking.errors'
import { parsePassengerEmail } from '@/src/booking/interface-adapters/passenger-email'
import { FakeBookings, makeBooking } from '../../fakes/fake-bookings'
import { FakeCurrentUser } from '../../fakes/fake-current-user'

describe('parsePassengerEmail', () => {
  test('accepts a real inbox and rejects the guest placeholder', () => {
    expect(parsePassengerEmail('  Ada@Example.com ')).toBe('ada@example.com')
    expect(parsePassengerEmail('temp@anonymous.placeholder.invalid')).toBeNull()
    expect(parsePassengerEmail('nope')).toBeNull()
  })
})

describe('savePassengerEmailUseCase', () => {
  test('stores the inbox on the caller pending booking', async () => {
    const bookings = new FakeBookings([makeBooking()])
    const save = savePassengerEmailUseCase(new FakeCurrentUser('user-a', true), bookings)

    await save('booking-1', 'ada@example.com')

    expect(bookings.bookings[0]?.passengerEmail).toBe('ada@example.com')
  })

  test('rejects a booking the caller does not own', async () => {
    const bookings = new FakeBookings([makeBooking()])
    const save = savePassengerEmailUseCase(new FakeCurrentUser('user-b', true), bookings)

    await expect(save('booking-1', 'ada@example.com')).rejects.toBeInstanceOf(BookingNotFoundError)
  })
})
