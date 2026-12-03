export class AuthenticationError extends Error {
  constructor(message = 'Invalid email or password', options?: ErrorOptions) {
    super(message, options)
    this.name = 'AuthenticationError'
  }
}

export class UnauthenticatedError extends Error {
  constructor(message = 'You must be signed in', options?: ErrorOptions) {
    super(message, options)
    this.name = 'UnauthenticatedError'
  }
}

export class UserAlreadyExistsError extends Error {
  constructor(message = 'A user with this email already exists', options?: ErrorOptions) {
    super(message, options)
    this.name = 'UserAlreadyExistsError'
  }
}
