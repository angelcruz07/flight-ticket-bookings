import { SeatIcon } from '@phosphor-icons/react/ssr'
import { formatPrice } from '@/app/flights/_lib/format'
import type { CheckoutDTO } from '@/src/booking/interface-adapters/controllers/get-checkout.controller'

export function PaymentSummary({ checkout }: { checkout: CheckoutDTO }) {
  return (
    <section aria-label="Resumen del pedido" className="glass-panel rounded-3xl p-4 sm:p-8">
      <div className="flex flex-col gap-2 font-mono text-[11px] uppercase tracking-widest text-slate-500 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-4 sm:text-xs">
        <span className="w-fit rounded bg-white/5 px-2 py-0.5 text-sodium">{checkout.flightCode}</span>
        <span className="min-w-0 text-pretty">
          {checkout.origin} a {checkout.destination}
        </span>
      </div>
      <div className="mt-5 flex items-end justify-between gap-3 sm:mt-6 sm:gap-4">
        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
          <SeatIcon aria-hidden weight="duotone" size={32} className="shrink-0 text-sodium" />
          <div className="min-w-0">
            <p className="text-sm text-slate-400">Asiento</p>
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
