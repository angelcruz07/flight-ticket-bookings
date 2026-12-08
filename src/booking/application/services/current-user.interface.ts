// Port: who is calling. Use cases authorize themselves instead of trusting callers.
export interface Caller {
  id: string
  isAnonymous: boolean
}

export interface ICurrentUserProvider {
  getUserId(): Promise<string | null>
  getCaller(): Promise<Caller | null>
  // Returns the caller's id, starting a guest session first when there is none.
  ensureUserId(): Promise<string>
}
