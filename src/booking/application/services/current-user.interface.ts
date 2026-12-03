// Port: who is calling. Use cases authorize themselves instead of trusting callers.
export interface ICurrentUserProvider {
  getUserId(): Promise<string | null>
}
