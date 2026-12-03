import { redirect } from 'next/navigation'
import { bookingContainer } from '@/src/booking/di/container'
import { holdSeatAction, releaseHoldAction } from '../[flightId]/actions'

const STATE_LABEL = {
  available: 'Available',
  held: 'Held by another traveler',
  mine: 'Your seat',
  pending: 'Payment in progress',
  sold: 'Sold'
} as const

// Dynamic on purpose: seat state is never cached (reads the session and the database).
export async function SeatMapSection({ flightId }: { flightId: string }) {
  const result = await bookingContainer.getSeatMapController({ flightId })

  if (!result.ok) {
    return (
      <section aria-label="Seat map" className="glass-panel rounded-3xl p-8 text-center text-slate-400">
        Seats are unavailable right now.
      </section>
    )
  }

  return (
    <section aria-label="Seat map" className="glass-panel rounded-3xl p-8">
      <p className="font-mono text-xs uppercase tracking-[0.3em] text-slate-500">Seat map</p>
      <ul className="mt-4 grid grid-cols-6 gap-2">
        {result.data.seats.map((seat) => (
          <li key={seat.id}>
            <form
              action={async () => {
                'use server'
                const outcome = seat.state === 'mine' ? await releaseHoldAction(seat.id) : await holdSeatAction(seat.id)
                if (!outcome.ok && outcome.code === 'UNAUTHENTICATED') redirect('/auth/sign-in')
              }}
            >
              <button
                type="submit"
                disabled={seat.state !== 'available' && seat.state !== 'mine'}
                aria-label={`Seat ${seat.label}: ${STATE_LABEL[seat.state]}`}
                className="w-full rounded-lg border border-white/10 px-2 py-2 font-mono text-sm text-slate-300 enabled:hover:border-sodium disabled:opacity-40"
              >
                {seat.label}
              </button>
            </form>
          </li>
        ))}
      </ul>
    </section>
  )
}
