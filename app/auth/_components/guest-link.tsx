import Link from 'next/link'

export function GuestLink() {
  return (
    <div className="mt-6 border-t border-white/10 pt-5 text-center text-sm text-slate-400">
      <Link
        href="/flights"
        className="rounded font-medium text-slate-200 underline decoration-white/30 underline-offset-4 hover:decoration-sodium focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sodium"
      >
        Continue as guest
      </Link>
      <p className="mt-1 text-xs text-slate-500">Pick a seat now. Sign in whenever you like.</p>
    </div>
  )
}
