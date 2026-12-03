import type { ActionFailureCode, ActionResult } from '@/src/booking/interface-adapters/action-result'

export type SeatAction = 'hold' | 'release'

export type SeatOutcome =
  | { kind: 'offline' }
  | { kind: 'network-failure' }
  | { kind: 'result'; result: ActionResult<unknown> }

export interface ToastDescriptor {
  tone: 'success' | 'warning' | 'error' | 'info'
  title: string
  description?: string
  // Named, not a function: this module stays pure and the component wires the behaviour.
  action?: 'release-current-hold'
}

export interface SeatFeedback {
  toast: ToastDescriptor | null
  redirectTo: string | null
  refresh: boolean
  // Domain failures are final answers from the server; they are never retried.
  retry: false
  // False when the request must not be sent at all (offline).
  sendRequest: boolean
}

const feedback = (partial: Partial<SeatFeedback> & Pick<SeatFeedback, 'toast'>): SeatFeedback => ({
  redirectTo: null,
  refresh: false,
  retry: false,
  sendRequest: true,
  ...partial
})

const FAILURES: Record<ActionFailureCode, SeatFeedback> = {
  SEAT_UNAVAILABLE: feedback({
    toast: {
      tone: 'warning',
      title: 'That seat was just taken',
      description: 'Someone else got there first. The map now shows the latest seats.'
    },
    refresh: true
  }),
  ACTIVE_HOLD_EXISTS: feedback({
    toast: {
      tone: 'warning',
      title: 'You already hold a seat',
      description: 'Release it before holding another one.',
      action: 'release-current-hold'
    },
    refresh: true
  }),
  // Holds create a guest session themselves, so this only happens when releasing
  // after the session vanished. Stay on the seat map and show the fresh state.
  UNAUTHENTICATED: feedback({
    toast: {
      tone: 'warning',
      title: 'Your session ended',
      description: 'Pick a seat again to start a new booking.'
    },
    refresh: true
  }),
  HOLD_NOT_RELEASABLE: feedback({
    toast: {
      tone: 'warning',
      title: 'This seat cannot be released',
      description: 'A payment is already in progress for it.'
    },
    refresh: true
  }),
  HOLD_EXPIRED: feedback({
    toast: { tone: 'warning', title: 'Your hold expired', description: 'The seat was released. Pick a seat again.' },
    refresh: true
  }),
  BOOKING_NOT_FOUND: feedback({
    toast: { tone: 'error', title: 'Booking not found', description: 'Pick a seat again to start a new booking.' },
    refresh: true
  }),
  INVALID_INPUT: feedback({
    toast: { tone: 'error', title: 'Something went wrong', description: 'Please reload the page and try again.' }
  })
}

export function describeOutcome(action: SeatAction, outcome: SeatOutcome): SeatFeedback {
  switch (outcome.kind) {
    case 'offline':
      return feedback({
        toast: {
          tone: 'warning',
          title: 'Connection needed',
          description: 'Seat changes are paused while you are offline.'
        },
        sendRequest: false
      })
    case 'network-failure':
      return feedback({
        toast: {
          tone: 'error',
          title: 'We could not reach the server',
          description: 'Check your connection. Your seat was not changed.'
        }
      })
    case 'result':
      if (!outcome.result.ok) return FAILURES[outcome.result.code]
      return feedback({
        toast:
          action === 'hold'
            ? { tone: 'success', title: 'Seat held', description: 'It is yours until the timer runs out.' }
            : { tone: 'success', title: 'Seat released' },
        refresh: true
      })
  }
}
