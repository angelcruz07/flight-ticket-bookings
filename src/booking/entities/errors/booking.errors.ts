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

export class PaymentAlreadyCompletedError extends Error {
  constructor(message = 'This payment was already completed', options?: ErrorOptions) {
    super(message, options)
    this.name = 'PaymentAlreadyCompletedError'
  }
}

export class PaymentCanceledError extends Error {
  constructor(message = 'This payment was canceled', options?: ErrorOptions) {
    super(message, options)
    this.name = 'PaymentCanceledError'
  }
}

export class PassengerEmailRequiredError extends Error {
  constructor(message = 'A guest checkout needs an email for the boarding pass', options?: ErrorOptions) {
    super(message, options)
    this.name = 'PassengerEmailRequiredError'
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
