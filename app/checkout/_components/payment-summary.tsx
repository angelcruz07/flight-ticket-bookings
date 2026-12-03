import { SeatIcon } from '@phosphor-icons/react/ssr'
import { formatPrice } from '@/app/flights/_lib/format'
import type { CheckoutDTO } from '@/src/booking/interface-adapters/controllers/get-checkout.controller'

export function PaymentSummary({ checkout }: { checkout: CheckoutDTO }) {
  return (
    <section aria-label="Order summary" className="glass-panel rounded-3xl p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4 font-mono text-xs uppercase tracking-widest text-slate-500">
        <span className="rounded bg-white/5 px-2 py-0.5 text-sodium">{checkout.flightCode}</span>
        <span>
          {checkout.origin} to {checkout.destination}
        </span>
      </div>
      <div className="mt-6 flex items-end justify-between gap-4">
        <div className="flex items-center gap-4">
          <SeatIcon aria-hidden weight="duotone" size={32} className="text-sodium" />
          <div>
            <p className="text-sm text-slate-400">Seat</p>
            <p className="font-mono text-3xl text-white">{checkout.seatLabel}</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-sm text-slate-400">Total</p>
          <p className="text-2xl font-semibold text-sodium-soft">{formatPrice(checkout.amountCents, checkout.currency)}</p>
        </div>
      </div>
    </section>
  )
}
