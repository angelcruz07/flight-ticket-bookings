import { LockSimpleIcon, SeatIcon } from '@phosphor-icons/react/ssr'
import Link from 'next/link'
import type { ServerHold } from '@/app/_lib/reconcile-hold'
import { formatPrice } from '../_lib/format'
import type { SeatMapFlight } from './seat-map'
import { HoldCountdown } from './hold-countdown'

interface HoldPanelProps {
  flight: SeatMapFlight
  hold: ServerHold | null
  serverNow: string
  online: boolean
  busy: boolean
  onRelease: () => void
  onExpire: () => void
}

const SECONDARY_BUTTON =
  'press rounded-full border border-white/15 px-5 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:border-white/30 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sodium'

const PRIMARY_BUTTON =
  'press rounded-full bg-sodium px-5 py-3 text-center text-sm font-semibold text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white'

export function HoldPanel({ flight, hold, serverNow, online, busy, onRelease, onExpire }: HoldPanelProps) {
  const price = formatPrice(flight.priceCents, flight.currency)

  return (
    <aside aria-label="Your seat" className="glass-panel h-fit rounded-3xl p-6 lg:sticky lg:top-6">
      {hold ? (
        <div className="grid gap-6">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-sm text-slate-400">Seat held for you</p>
              <p className="mt-1 font-mono text-4xl text-sodium">{hold.seatLabel}</p>
            </div>
            <p className="text-right text-lg font-semibold text-sodium-soft">{price}</p>
          </div>

          {hold.holdExpiresAt ? (
            <HoldCountdown holdExpiresAt={hold.holdExpiresAt} serverNow={serverNow} onExpire={onExpire} />
          ) : (
            <p className="flex items-center gap-2 rounded-2xl bg-white/5 p-4 text-sm text-slate-300">
              <LockSimpleIcon aria-hidden weight="duotone" size={18} className="text-sodium" />
              Payment in progress. This seat is locked to you.
            </p>
          )}

          <div className="grid gap-3">
            {online && hold.bookingId ? (
              <Link href={`/checkout/${hold.bookingId}`} className={PRIMARY_BUTTON}>
                {hold.holdExpiresAt ? 'Continue to checkout' : 'Resume payment'}
              </Link>
            ) : (
              <>
                <button type="button" disabled aria-disabled className={`${PRIMARY_BUTTON} opacity-40`}>
                  Continue to checkout
                </button>
                <p className="text-center text-xs text-slate-500">Payment needs a connection.</p>
              </>
            )}
            {hold.holdExpiresAt ? (
              <button type="button" onClick={onRelease} disabled={!online || busy} className={SECONDARY_BUTTON}>
                Release seat
              </button>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="grid gap-4 text-center">
          <SeatIcon aria-hidden weight="duotone" size={36} className="mx-auto text-slate-500" />
          <div>
            <p className="font-medium text-white">No seat held yet</p>
            <p className="mt-1 text-sm text-slate-400">
              Pick an available seat and we keep it yours while you check out.
            </p>
          </div>
          <p className="border-t border-white/10 pt-4 text-sm text-slate-400">
            Fare per seat <span className="ml-2 font-semibold text-sodium-soft">{price}</span>
          </p>
        </div>
      )}
    </aside>
  )
}
