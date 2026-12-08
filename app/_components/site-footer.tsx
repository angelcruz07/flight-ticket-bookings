import Link from 'next/link'
import { AirplaneTiltIcon } from '@phosphor-icons/react/ssr'
import { SignInLink } from './sign-in-link'

const columnTitle =
  'font-mono text-[11px] uppercase tracking-[0.22em] text-slate-500'
const columnLink =
  'text-sm text-slate-300 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sodium'

export function SiteFooter() {
  return (
    <footer className="border-t border-white/10 bg-ink">
      <div className="page-gutter mx-auto grid w-full max-w-6xl gap-10 py-12 sm:grid-cols-2 sm:py-16 lg:grid-cols-4">
        <div className="sm:col-span-2 lg:col-span-2">
          <p className="flex items-center gap-2 text-sm font-semibold text-white">
            <AirplaneTiltIcon
              weight="fill"
              className="size-4 text-sodium"
              aria-hidden
            />
            Salidas nocturnas
          </p>
          <p className="mt-3 max-w-sm text-sm text-pretty text-slate-400">
            Aerolínea de salidas nocturnas. Busca una ruta, elige tu asiento en
            la cabina y resérvalo mientras pagas.
          </p>
        </div>
        <div>
          <p className={columnTitle}>Volar</p>
          <ul className="mt-3 grid gap-2">
            <li>
              <Link href="/flights" className={columnLink}>
                Todas las salidas
              </Link>
            </li>
            <li>
              <Link href="/#destinos" className={columnLink}>
                Destinos
              </Link>
            </li>
            <li>
              <Link href="/#buscar" className={columnLink}>
                Buscar vuelo
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <p className={columnTitle}>Cuenta</p>
          <ul className="mt-3 grid gap-2">
            <li>
              <SignInLink className={columnLink} />
            </li>
            <li>
              <Link href="/auth/sign-up" className={columnLink}>
                Crear cuenta
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="page-gutter mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 py-4 font-mono text-[11px] uppercase tracking-widest text-slate-500">
          <span>Salidas nocturnas</span>
          <span>Horarios en UTC</span>
        </div>
      </div>
    </footer>
  )
}
