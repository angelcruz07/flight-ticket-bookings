// Port: hands everything a guest owns to the account they just signed in to or
// registered, so deleting the guest user can never cascade bookings away.
export interface IGuestBookingsTransfer {
  /**
   * Moves the guest's seats and bookings to the target user. When the target
   * already has an active hold, the guest's unpaid hold is released instead so
   * the one-active-hold-per-user rule keeps holding.
   */
  transfer(input: { fromUserId: string; toUserId: string }): Promise<void>
}
