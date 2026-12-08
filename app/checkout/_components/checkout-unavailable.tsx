import { ClockCountdownIcon } from '@phosphor-icons/react/ssr'
import Link from 'next/link'

const COPY = {
  HOLD_EXPIRED: {
    title: 'Se acabó el tiempo de tu reserva',
    description: 'Liberamos el asiento para que otros puedan reservarlo. Elige otro para empezar de nuevo.'
  },
  BOOKING_NOT_FOUND: {
    title: 'No encontramos esta reserva',
    description: 'Puede que se haya completado, cancelado o liberado. Elige un asiento para una nueva reserva.'
  },
  INVALID_INPUT: {
    title: 'No encontramos esta reserva',
    description: 'El enlace de pago no es válido. Elige un asiento para una nueva reserva.'
  },
  PAYMENT_CANCELED: {
    title: 'Este pago ya no se puede usar',
    description: 'El cobro se canceló. Elige un asiento para empezar una nueva reserva.'
  }
} as const

export type CheckoutUnavailableReason = keyof typeof COPY

export function CheckoutUnavailable({ reason }: { reason: CheckoutUnavailableReason }) {
  const { title, description } = COPY[reason]
  return (
    <section className="glass-panel grid gap-4 rounded-3xl p-6 text-center sm:p-10">
      <ClockCountdownIcon aria-hidden weight="duotone" size={40} className="mx-auto text-sodium" />
      <h1 className="text-xl font-semibold text-white">{title}</h1>
      <p className="mx-auto max-w-sm text-sm text-slate-400">{description}</p>
      <Link
        href="/flights"
        className="press mx-auto mt-2 rounded-full bg-sodium px-6 py-3 text-sm font-semibold text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sodium"
      >
        Volver a los vuelos
      </Link>
    </section>
  )
}
