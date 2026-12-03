export class SeatUnavailableError extends Error {
  constructor(message = 'This seat is no longer available', options?: ErrorOptions) {
    super(message, options)
    this.name = 'SeatUnavailableError'
  }
}

export class ActiveHoldExistsError extends Error {
  constructor(message = 'You already hold another seat. Release it first', options?: ErrorOptions) {
    super(message, options)
    this.name = 'ActiveHoldExistsError'
  }
}

export class HoldNotReleasableError extends Error {
  constructor(message = 'This seat hold cannot be released', options?: ErrorOptions) {
    super(message, options)
    this.name = 'HoldNotReleasableError'
  }
}

export class HoldExpiredError extends Error {
  constructor(message = 'Your seat hold has expired', options?: ErrorOptions) {
    super(message, options)
    this.name = 'HoldExpiredError'
  }
}

export class BookingNotFoundError extends Error {
  constructor(message = 'Booking not found', options?: ErrorOptions) {
    super(message, options)
    this.name = 'BookingNotFoundError'
  }
}

export class InvalidWebhookSignatureError extends Error {
  constructor(message = 'Invalid webhook signature', options?: ErrorOptions) {
    super(message, options)
    this.name = 'InvalidWebhookSignatureError'
  }
}
