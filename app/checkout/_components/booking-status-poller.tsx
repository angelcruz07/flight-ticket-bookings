'use client'

import { CheckCircleIcon, WarningCircleIcon } from '@phosphor-icons/react'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { createConnectionWatcher } from '@/app/_lib/online-store'
import { retryWithBackoff } from '@/app/_lib/retry-with-backoff'
import type { BookingStatusDTO } from '@/src/booking/interface-adapters/controllers/get-booking-status.controller'
import { getBookingStatusAction, sendBoardingPassAction } from '../[bookingId]/actions'

const POLL_INTERVAL_MS = 1500
const MAX_POLLS = 40

// The webhook is the only thing that settles a booking, so the page waits for it.
export function BookingStatusPoller({ initial }: { initial: BookingStatusDTO }) {
  const [booking, setBooking] = useState(initial)
  const [gaveUp, setGaveUp] = useState(false)

  useEffect(() => {
    if (initial.status !== 'PENDING') return
    let cancelled = false

    async function poll() {
      for (let attempt = 0; attempt < MAX_POLLS && !cancelled; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS))
        if (cancelled) return
        try {
          const result = await retryWithBackoff(() => getBookingStatusAction(initial.bookingId), {
            waitForOnline: createConnectionWatcher(window)
          })
          if (cancelled) return
          if (result.ok) {
            setBooking(result.data)
            if (result.data.status !== 'PENDING') return
          }
        } catch {
          // Keep polling: the next round retries.
        }
      }
      if (!cancelled) setGaveUp(true)
    }

    void poll()
    return () => {
      cancelled = true
    }
  }, [initial.bookingId, initial.status])

  if (booking.status === 'CONFIRMED') {
    return <ConfirmedPanel booking={booking} />
  }

  if (booking.status === 'FAILED' || booking.status === 'EXPIRED') {
    return (
      <Panel
        icon={<WarningCircleIcon aria-hidden weight="duotone" size={44} className="text-rose-300" />}
        title="El pago no se completó"
        description="No se cobró este asiento, o el cargo se revisará. Elige un asiento para intentarlo de nuevo."
      />
    )
  }

  return (
    <div role="status" aria-live="polite" className="glass-panel grid gap-3 rounded-3xl p-6 text-center sm:p-10">
      <span aria-hidden className="mx-auto size-8 animate-spin rounded-full border-2 border-white/15 border-t-sodium" />
      <h1 className="text-xl font-semibold text-white">Confirmando tu pago</h1>
      <p className="text-sm text-slate-400">
        {gaveUp
          ? 'Esto está tardando más de lo habitual. Puedes salir de esta página: confirmaremos el asiento en cuanto se acredite el pago.'
          : 'Suele tardar unos segundos.'}
      </p>
    </div>
  )
}

function ConfirmedPanel({ booking }: { booking: BookingStatusDTO }) {
  const [email, setEmail] = useState('')
  const [delivery, setDelivery] = useState<'ask' | 'sent' | 'saved'>(booking.ticketEmailed ? 'sent' : 'ask')
  const [notice, setNotice] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const ask = delivery === 'ask' && booking.needsEmail && !booking.ticketEmailed

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    setPending(true)
    setNotice(null)
    try {
      const result = await sendBoardingPassAction(booking.bookingId, email.trim())
      if (!result.ok) {
        setNotice(
          result.code === 'INVALID_INPUT' ? 'Introduce un correo válido.' : 'No pudimos enviar el pase. Inténtalo de nuevo.'
        )
        return
      }
      setDelivery(result.data.emailed ? 'sent' : 'saved')
    } catch {
      setNotice('No pudimos contactar al servidor. Inténtalo de nuevo.')
    } finally {
      setPending(false)
    }
  }

  return (
    <section role="status" className="glass-panel grid gap-4 rounded-3xl p-6 text-center sm:p-10">
      <div className="mx-auto">
        <CheckCircleIcon aria-hidden weight="duotone" size={44} className="text-signal" />
      </div>
      <h1 className="text-xl font-semibold text-white">Reserva confirmada</h1>
      <p className="mx-auto max-w-sm text-sm text-slate-400">
        El asiento {booking.seatLabel} del vuelo {booking.flightCode} es tuyo.{' '}
        {delivery === 'sent'
          ? 'Te enviamos el pase de abordar en PDF a tu correo.'
          : 'Descarga tu pase de abordar en PDF.'}
      </p>
      {ask ? (
        <form onSubmit={submit} className="mx-auto grid w-full max-w-sm gap-2 text-left">
          <label htmlFor="pass-email" className="text-sm font-medium text-slate-300">
            Correo electrónico
          </label>
          <input
            id="pass-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="tu@correo.com"
            className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-base text-white placeholder:text-slate-500 hover:border-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sodium"
          />
          <p className="text-xs text-slate-500">Te enviamos el pase de abordar en PDF a este correo.</p>
          <button
            type="submit"
            disabled={pending}
            className="press mt-1 rounded-full bg-sodium px-5 py-3 text-sm font-semibold text-ink disabled:cursor-not-allowed disabled:opacity-40"
          >
            {pending ? 'Enviando…' : 'Enviar pase'}
          </button>
        </form>
      ) : null}
      {delivery === 'saved' ? (
        <p className="text-sm text-slate-400">Guardamos tu correo. Descarga el pase si el mensaje tarda.</p>
      ) : null}
      {notice ? (
        <p role="alert" className="text-sm text-rose-200">
          {notice}
        </p>
      ) : null}
      <div className="mx-auto mt-2 flex flex-wrap items-center justify-center gap-3">
        <a
          href={`/api/bookings/${booking.bookingId}/ticket`}
          className="press rounded-full bg-sodium px-6 py-3 text-sm font-semibold text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sodium"
        >
          Descargar pase (PDF)
        </a>
        <Link
          href="/flights"
          className="press rounded-full border border-white/15 px-6 py-3 text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          Volver a los vuelos
        </Link>
      </div>
    </section>
  )
}

function Panel({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <section role="status" className="glass-panel grid gap-4 rounded-3xl p-6 text-center sm:p-10">
      <div className="mx-auto">{icon}</div>
      <h1 className="text-xl font-semibold text-white">{title}</h1>
      <p className="mx-auto max-w-sm text-sm text-slate-400">{description}</p>
      <Link
        href="/flights"
        className="press mx-auto mt-2 rounded-full bg-sodium px-6 py-3 text-sm font-semibold text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sodium"
      >
        Volver a los vuelos
      </Link>
    </section>
  )
}
