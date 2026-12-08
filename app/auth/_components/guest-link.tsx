import Link from 'next/link'

export function GuestLink() {
  return (
    <div className="mt-6 border-t border-white/10 pt-5 text-center text-sm text-slate-400">
      <Link
        href="/flights"
        className="rounded font-medium text-slate-200 underline decoration-white/30 underline-offset-4 hover:decoration-sodium focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sodium"
      >
        Continuar como invitado
      </Link>
      <p className="mt-1 text-xs text-slate-500">Elige un asiento ahora. Inicia sesión cuando quieras.</p>
    </div>
  )
}
