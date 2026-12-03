export class InputParseError extends Error {
  constructor(
    message: string,
    public readonly fieldErrors: Record<string, string[] | undefined> = {},
    options?: ErrorOptions
  ) {
    super(message, options)
    this.name = 'InputParseError'
  }
}
