import {
  ClockCountdownIcon,
  SeatIcon,
  TicketIcon
} from '@phosphor-icons/react/ssr'

const points = [
  {
    title: 'Cabina a la vista',
    body: 'Antes de pagar ves el mapa y eliges el asiento. No es una fila asignada al azar.',
    icon: SeatIcon
  },
  {
    title: 'Apartado mientras pagas',
    body: 'El asiento queda reservado durante el pago para que nadie más lo tome.',
    icon: ClockCountdownIcon
  },
  {
    title: 'Pase al confirmar',
    body: 'Cuando el pago se confirma, tu pase de abordar queda listo para el viaje.',
    icon: TicketIcon
  }
]

export function CabinExperience() {
  return (
    <section id="experiencia" className="scroll-mt-24 border-t border-white/10">
      <div className="page-gutter mx-auto w-full max-w-6xl py-16 sm:py-24">
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-sodium">
          A bordo
        </p>
        <h2 className="mt-3 max-w-xl text-3xl font-semibold tracking-tight text-balance text-white sm:text-4xl">
          Viaja con el asiento ya elegido
        </h2>
        <ul className="mt-8 grid gap-4 lg:grid-cols-3">
          {points.map((point) => {
            const Icon = point.icon
            return (
              <li key={point.title} className="glass-panel rounded-3xl p-6">
                <Icon
                  weight="duotone"
                  className="size-7 text-sodium"
                  aria-hidden
                />
                <h3 className="mt-5 text-lg font-semibold text-white">
                  {point.title}
                </h3>
                <p className="mt-2 text-sm text-pretty text-slate-400">
                  {point.body}
                </p>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
