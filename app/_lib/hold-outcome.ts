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
      title: 'Ese asiento acaba de ocuparse',
      description: 'Alguien se adelantó. El mapa ya muestra los asientos actualizados.'
    },
    refresh: true
  }),
  ACTIVE_HOLD_EXISTS: feedback({
    toast: {
      tone: 'warning',
      title: 'Ya tienes un asiento reservado',
      description: 'Libéralo antes de reservar otro.',
      action: 'release-current-hold'
    },
    refresh: true
  }),
  // Holds create a guest session themselves, so this only happens when releasing
  // after the session vanished. Stay on the seat map and show the fresh state.
  UNAUTHENTICATED: feedback({
    toast: {
      tone: 'warning',
      title: 'Tu sesión terminó',
      description: 'Elige un asiento de nuevo para empezar otra reserva.'
    },
    refresh: true
  }),
  HOLD_NOT_RELEASABLE: feedback({
    toast: {
      tone: 'warning',
      title: 'Este asiento no se puede liberar',
      description: 'Ya hay un pago en curso para este asiento.'
    },
    refresh: true
  }),
  HOLD_EXPIRED: feedback({
    toast: { tone: 'warning', title: 'Tu reserva expiró', description: 'El asiento se liberó. Elige otro asiento.' },
    refresh: true
  }),
  BOOKING_NOT_FOUND: feedback({
    toast: { tone: 'error', title: 'Reserva no encontrada', description: 'Elige un asiento para empezar una nueva reserva.' },
    refresh: true
  }),
  PAYMENT_COMPLETED: feedback({
    toast: { tone: 'info', title: 'Este pago ya se completó', description: 'Revisa el estado de tu reserva.' }
  }),
  PASSENGER_EMAIL_REQUIRED: feedback({
    toast: {
      tone: 'warning',
      title: 'Necesitamos tu correo',
      description: 'Escríbelo para enviarte el pase de abordar.'
    }
  }),
  PAYMENT_CANCELED: feedback({
    toast: {
      tone: 'warning',
      title: 'Este pago ya no se puede usar',
      description: 'Elige un asiento para empezar una nueva reserva.'
    },
    refresh: true
  }),
  INVALID_INPUT: feedback({
    toast: { tone: 'error', title: 'Algo salió mal', description: 'Recarga la página e inténtalo de nuevo.' }
  })
}

export function describeOutcome(action: SeatAction, outcome: SeatOutcome): SeatFeedback {
  switch (outcome.kind) {
    case 'offline':
      return feedback({
        toast: {
          tone: 'warning',
          title: 'Se necesita conexión',
          description: 'Los cambios de asiento están en pausa mientras estás sin conexión.'
        },
        sendRequest: false
      })
    case 'network-failure':
      return feedback({
        toast: {
          tone: 'error',
          title: 'No pudimos contactar al servidor',
          description: 'Revisa tu conexión. Tu asiento no cambió.'
        }
      })
    case 'result':
      if (!outcome.result.ok) return FAILURES[outcome.result.code]
      return feedback({
        toast:
          action === 'hold'
            ? { tone: 'success', title: 'Asiento reservado', description: 'Es tuyo hasta que se acabe el tiempo.' }
            : { tone: 'success', title: 'Asiento liberado' },
        refresh: true
      })
  }
}
