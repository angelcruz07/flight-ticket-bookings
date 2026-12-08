export class AuthenticationError extends Error {
  constructor(message = 'Correo o contraseña incorrectos', options?: ErrorOptions) {
    super(message, options)
    this.name = 'AuthenticationError'
  }
}

export class UnauthenticatedError extends Error {
  constructor(message = 'Debes iniciar sesión', options?: ErrorOptions) {
    super(message, options)
    this.name = 'UnauthenticatedError'
  }
}

export class UserAlreadyExistsError extends Error {
  constructor(message = 'Ya existe una cuenta con este correo', options?: ErrorOptions) {
    super(message, options)
    this.name = 'UserAlreadyExistsError'
  }
}
