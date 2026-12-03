import { bookingContainer } from '@/src/booking/di/container'
import { SeatMap, type SeatMapFlight } from './seat-map'

// Dynamic on purpose: seat state is never cached (reads the session and the database).
export async function SeatMapSection({ flight }: { flight: SeatMapFlight }) {
  const result = await bookingContainer.getSeatMapController({ flightId: flight.id })

  if (!result.ok) {
    return (
      <section aria-label="Seat map" className="glass-panel rounded-3xl p-8 text-center text-slate-400">
        Seats are unavailable right now.
      </section>
    )
  }

  return <SeatMap flight={flight} seats={result.data.seats} serverNow={result.data.serverNow} />
}
