// Port: who is calling. Use cases authorize themselves instead of trusting callers.
export interface ICurrentUserProvider {
  getUserId(): Promise<string | null>
  // Returns the caller's id, starting a guest session first when there is none.
  ensureUserId(): Promise<string>
}
