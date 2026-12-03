import Link from 'next/link'

export default function CheckoutLayout({ children }: LayoutProps<'/checkout'>) {
  return (
    <div className="relative min-h-screen flex-1 overflow-hidden bg-ink text-slate-200">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(60%_80%_at_50%_0%,rgb(245_165_36/0.14),transparent)]"
      />
      <header className="relative mx-auto flex w-full max-w-3xl items-center justify-between px-6 pt-8">
        <Link href="/" className="font-mono text-xs uppercase tracking-[0.3em] text-sodium">
          Night Departures
        </Link>
        <span className="font-mono text-xs uppercase tracking-widest text-slate-500">Secure checkout</span>
      </header>
      <div className="relative mx-auto w-full max-w-3xl px-6 pb-20 pt-10">{children}</div>
    </div>
  )
}
