import { ClockCountdownIcon } from '@phosphor-icons/react/ssr'
import Link from 'next/link'

const COPY = {
  HOLD_EXPIRED: {
    title: 'Your seat hold ran out',
    description: 'The seat was released so others can book it. Pick a seat again to start over.'
  },
  BOOKING_NOT_FOUND: {
    title: 'We could not find this booking',
    description: 'It may have been completed, cancelled or released. Pick a seat to start a new booking.'
  },
  INVALID_INPUT: {
    title: 'We could not find this booking',
    description: 'The checkout link looks wrong. Pick a seat to start a new booking.'
  }
} as const

export type CheckoutUnavailableReason = keyof typeof COPY

export function CheckoutUnavailable({ reason }: { reason: CheckoutUnavailableReason }) {
  const { title, description } = COPY[reason]
  return (
    <section className="glass-panel grid gap-4 rounded-3xl p-10 text-center">
      <ClockCountdownIcon aria-hidden weight="duotone" size={40} className="mx-auto text-sodium" />
      <h1 className="text-xl font-semibold text-white">{title}</h1>
      <p className="mx-auto max-w-sm text-sm text-slate-400">{description}</p>
      <Link
        href="/flights"
        className="press mx-auto mt-2 rounded-full bg-sodium px-6 py-3 text-sm font-semibold text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sodium"
      >
        Back to flights
      </Link>
    </section>
  )
}
