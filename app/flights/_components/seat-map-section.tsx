import { bookingContainer } from '@/src/booking/di/container'
import { SeatMap, type SeatMapFlight } from './seat-map'

// Dynamic on purpose: seat state is never cached (reads the session and the database).
export async function SeatMapSection({ flight }: { flight: SeatMapFlight }) {
  const result = await bookingContainer.getSeatMapController({ flightId: flight.id })

  if (!result.ok) {
    return (
      <section aria-label="Mapa de asientos" className="glass-panel rounded-3xl p-5 text-center text-pretty text-slate-400 sm:p-8">
        Los asientos no están disponibles en este momento.
      </section>
    )
  }

  return <SeatMap flight={flight} seats={result.data.seats} serverNow={result.data.serverNow} />
}
