import Link from 'next/link'
import type { FlightDTO } from '@/src/flights/interface-adapters/flight.dto'
import { airportCode, airportGradient, airportName } from '@/app/_lib/airports'
import { formatPrice } from '@/app/flights/_lib/format'

const SKYLINES = [
  'M0 120 L0 74 L22 74 L22 48 L40 48 L40 68 L62 68 L62 36 L86 36 L86 62 L108 62 L108 24 L132 24 L132 58 L156 58 L156 40 L184 40 L184 70 L208 70 L208 46 L232 46 L232 64 L258 64 L258 30 L286 30 L286 66 L320 66 L320 120 Z',
  'M0 120 L0 80 L16 80 L16 58 L34 58 L34 42 L58 42 L58 70 L78 70 L78 34 L104 34 L104 18 L128 18 L128 52 L150 52 L150 66 L176 66 L176 38 L202 38 L202 54 L226 54 L226 28 L252 28 L252 62 L278 62 L278 76 L320 76 L320 120 Z',
  'M0 120 L0 68 L28 68 L28 50 L48 50 L48 32 L70 32 L70 58 L92 58 L92 22 L118 22 L118 44 L142 44 L142 64 L168 64 L168 36 L196 36 L196 52 L220 52 L220 26 L248 26 L248 48 L274 48 L274 70 L320 70 L320 120 Z'
]

export function DestinationCard({ flight }: { flight: FlightDTO }) {
  const destination = airportName(flight.destination)
  const skyline =
    SKYLINES[
      flight.code.charCodeAt(flight.code.length - 1) % SKYLINES.length
    ] ?? SKYLINES[0]

  return (
    <Link
      href={`/flights?to=${encodeURIComponent(flight.destination)}`}
      prefetch={true}
      className="press group overflow-hidden rounded-3xl border border-white/10 bg-ink-raised transition-colors hover:border-sodium/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sodium">
      <div
        className="relative h-44 overflow-hidden"
        style={{ background: airportGradient(flight.destination) }}>
        <p className="absolute top-4 left-5 font-mono text-4xl tracking-tight text-white">
          {airportCode(flight.destination)}
        </p>
        <p className="absolute top-5 right-5 font-mono text-[11px] uppercase tracking-widest text-white/80">
          {flight.code}
        </p>
        <svg
          viewBox="0 0 320 120"
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-0 h-24 w-full"
          aria-hidden>
          <path fill="rgb(255 255 255 / 0.16)" d={skyline} />
        </svg>
      </div>
      <div className="flex items-end justify-between gap-3 p-5">
        <div className="min-w-0">
          <h3 className="truncate text-lg font-semibold text-white">
            {destination}
          </h3>
          <p className="mt-1 truncate text-sm text-slate-400">
            Desde {airportName(flight.origin)}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="font-mono text-[10px] uppercase tracking-widest text-slate-500">
            Desde
          </p>
          <p className="text-lg font-semibold text-sodium-soft">
            {formatPrice(flight.priceCents, flight.currency)}
          </p>
        </div>
      </div>
    </Link>
  )
}
