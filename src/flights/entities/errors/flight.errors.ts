export class FlightNotFoundError extends Error {
  constructor(message = 'Flight not found', options?: ErrorOptions) {
    super(message, options)
    this.name = 'FlightNotFoundError'
  }
}
