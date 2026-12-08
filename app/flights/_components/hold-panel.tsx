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
  'press inline-flex min-h-11 items-center justify-center rounded-full border border-white/15 px-3 py-2.5 text-center text-sm leading-tight font-medium text-slate-200 transition-colors hover:border-white/30 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sodium'

const PRIMARY_BUTTON =
  'press inline-flex min-h-11 items-center justify-center rounded-full bg-sodium px-3 py-2.5 text-center text-sm leading-tight font-semibold text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white'

export function HoldPanel({ flight, hold, serverNow, online, busy, onRelease, onExpire }: HoldPanelProps) {
  const price = formatPrice(flight.priceCents, flight.currency)

  return (
    <aside aria-label="Tu asiento" className="glass-panel hold-dock h-fit">
      {hold ? (
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-x-3 gap-y-3 lg:gap-y-6">
          <div className="min-w-0">
            <p className="text-xs text-slate-400 lg:text-sm">Asiento reservado para ti</p>
            <p className="mt-0.5 font-mono text-3xl leading-none text-sodium lg:mt-1 lg:text-4xl">{hold.seatLabel}</p>
          </div>
          <div className="col-start-2 row-start-1 flex flex-col items-end gap-1 lg:col-span-2 lg:col-start-1 lg:row-start-2 lg:items-stretch">
            {hold.holdExpiresAt ? (
              <HoldCountdown
                holdExpiresAt={hold.holdExpiresAt}
                serverNow={serverNow}
                onExpire={onExpire}
                placement="dock"
              />
            ) : null}
            <p className="text-sm font-semibold text-sodium-soft lg:hidden">{price}</p>
          </div>
          <p className="col-start-2 row-start-1 hidden text-right text-lg font-semibold text-sodium-soft lg:block">
            {price}
          </p>

          {hold.holdExpiresAt ? null : (
            <p className="col-span-2 flex items-center gap-2 rounded-2xl bg-white/5 p-3 text-xs text-slate-300 lg:p-4 lg:text-sm">
              <LockSimpleIcon aria-hidden weight="duotone" size={18} className="shrink-0 text-sodium" />
              Pago en curso. Este asiento está bloqueado para ti.
            </p>
          )}

          <div className="col-span-2 grid grid-cols-2 gap-2 lg:grid-cols-1 lg:gap-3">
            {online && hold.bookingId ? (
              <Link
                href={`/checkout/${hold.bookingId}`}
                className={`${PRIMARY_BUTTON} ${hold.holdExpiresAt ? '' : 'col-span-2 lg:col-span-1'}`}
              >
                {hold.holdExpiresAt ? 'Continuar al pago' : 'Reanudar el pago'}
              </Link>
            ) : (
              <>
                <button
                  type="button"
                  disabled
                  aria-disabled
                  className={`${PRIMARY_BUTTON} opacity-40 ${hold.holdExpiresAt ? '' : 'col-span-2 lg:col-span-1'}`}
                >
                  Continuar al pago
                </button>
                <p className="col-span-2 text-center text-xs text-slate-500">El pago necesita conexión.</p>
              </>
            )}
            {hold.holdExpiresAt ? (
              <button type="button" onClick={onRelease} disabled={!online || busy} className={SECONDARY_BUTTON}>
                Liberar asiento
              </button>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-3 lg:grid lg:justify-items-center lg:gap-4 lg:text-center">
          <SeatIcon aria-hidden weight="duotone" size={36} className="hidden text-slate-500 lg:mx-auto lg:block" />
          <div className="min-w-0 text-left lg:text-center">
            <p className="font-medium text-white">Aún no tienes un asiento</p>
            <p className="mt-0.5 text-sm text-slate-400 lg:hidden">Toca uno libre para reservarlo.</p>
            <p className="mt-1 hidden text-sm text-slate-400 lg:block">
              Elige un asiento libre y lo reservamos mientras pagas.
            </p>
          </div>
          <p className="shrink-0 text-right text-sm text-slate-400 lg:w-full lg:border-t lg:border-white/10 lg:pt-4 lg:text-center">
            <span className="block font-mono text-[11px] uppercase tracking-widest text-slate-500 lg:inline">Tarifa</span>
            <span className="font-semibold text-sodium-soft lg:ml-2">{price}</span>
          </p>
        </div>
      )}
    </aside>
  )
}
