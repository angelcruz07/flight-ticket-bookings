'use client'

import { PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js'
import type { StripeError } from '@stripe/stripe-js'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { useToast } from '@/app/_components/toast-context'
import { createConnectionWatcher } from '@/app/_lib/online-store'
import { retryWithBackoff } from '@/app/_lib/retry-with-backoff'
import { useOnlineStatus } from '@/app/_lib/use-online-status'
import { HoldCountdown } from '@/app/flights/_components/hold-countdown'
import { formatPrice } from '@/app/flights/_lib/format'
import type { CheckoutDTO } from '@/src/booking/interface-adapters/controllers/get-checkout.controller'
import { revertPaymentAction, savePassengerEmailAction, startPaymentAction } from '../[bookingId]/actions'

function isDeliverableEmail(value: string): boolean {
  const email = value.trim().toLowerCase()
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && !email.endsWith('@anonymous.placeholder.invalid')
}

type Phase = 'idle' | 'submitting' | 'expired' | 'declined'

export function PaymentForm({ checkout }: { checkout: CheckoutDTO }) {
  const stripe = useStripe()
  const elements = useElements()
  const router = useRouter()
  const online = useOnlineStatus()
  const { toast } = useToast()
  const [phase, setPhase] = useState<Phase>('idle')
  const [message, setMessage] = useState<string | null>(null)
  const [email, setEmail] = useState(checkout.passengerEmail ?? '')
  const emailReady = !checkout.askForEmail || isDeliverableEmail(email)

  const canPay = Boolean(stripe && elements) && online && phase === 'idle' && emailReady

  function expire() {
    setPhase('expired')
    setMessage(null)
    toast({ tone: 'warning', title: 'Tu reserva expiró', description: 'El asiento volvió a estar disponible.' })
  }

  // Undo startPayment after a client-side error. A decline is different: Stripe tells the
  // server and the webhook releases the seat, so reverting there would race the webhook.
  async function revert() {
    try {
      const result = await retryWithBackoff(() => revertPaymentAction(checkout.bookingId), {
        waitForOnline: createConnectionWatcher(window)
      })
      if (!result.ok) {
        if (result.code === 'HOLD_EXPIRED') return expire()
        return
      }
      // reverted=false: a webhook already settled the payment; the confirmation page shows the outcome.
      if (!result.data.reverted) router.push(`/checkout/${checkout.bookingId}/complete`)
    } catch {
      toast({ tone: 'error', title: 'No pudimos contactar al servidor', description: 'Tu asiento sigue bloqueado mientras reintentamos.' })
    }
  }

  async function handleConfirmError(error: StripeError) {
    if (error.type === 'card_error') {
      setPhase('declined')
      setMessage(error.message ?? 'Tu tarjeta fue rechazada.')
      toast({ tone: 'error', title: 'Pago rechazado', description: 'Estamos liberando el asiento.' })
      return
    }
    setMessage(error.message ?? 'No se pudo completar el pago.')
    toast({ tone: 'warning', title: 'Pago no completado', description: 'Tu asiento sigue reservado. Inténtalo de nuevo.' })
    await revert()
    setPhase((current) => (current === 'expired' ? current : 'idle'))
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!stripe || !elements || !canPay) return

    setPhase('submitting')
    setMessage(null)
    let started = false
    try {
      if (checkout.askForEmail) {
        const saved = await savePassengerEmailAction(checkout.bookingId, email.trim())
        if (!saved.ok) {
          setMessage(
            saved.code === 'INVALID_INPUT'
              ? 'Introduce un correo válido.'
              : 'No pudimos guardar tu correo. Inténtalo de nuevo.'
          )
          setPhase('idle')
          return
        }
      }

      // Validate the form and collect wallet data BEFORE touching the seat state.
      const submitted = await elements.submit()
      if (submitted.error) {
        setMessage(submitted.error.message ?? 'Revisa los datos de pago e inténtalo de nuevo.')
        setPhase('idle')
        return
      }

      const start = await startPaymentAction(checkout.bookingId)
      if (!start.ok) {
        if (start.code === 'UNAUTHENTICATED') return router.push('/auth/sign-in')
        if (start.code === 'PASSENGER_EMAIL_REQUIRED') {
          setMessage('Escribe tu correo para enviarte el pase.')
          setPhase('idle')
          return
        }
        return expire()
      }
      started = true

      const { error } = await stripe.confirmPayment({
        elements,
        confirmParams: { return_url: `${window.location.origin}/checkout/${checkout.bookingId}/complete` }
      })
      // Reaching this line means no redirect happened: confirmation failed on the client.
      if (error) await handleConfirmError(error)
    } catch {
      setMessage('Perdimos la conexión. Tu asiento sigue reservado. Inténtalo de nuevo.')
      if (started) await revert()
      setPhase((current) => (current === 'expired' ? current : 'idle'))
    }
  }

  if (phase === 'expired') {
    return (
      <section className="glass-panel grid gap-4 rounded-3xl p-5 text-center sm:p-8">
        <h2 className="text-lg font-semibold text-white">Se acabó el tiempo de tu reserva</h2>
        <p className="text-sm text-slate-400">El asiento se liberó. Elige otro para empezar de nuevo.</p>
        <Link href="/flights" className="press mx-auto rounded-full bg-sodium px-6 py-3 text-sm font-semibold text-ink">
          Volver a los vuelos
        </Link>
      </section>
    )
  }

  return (
    <form onSubmit={handleSubmit} aria-label="Pago" className="glass-panel grid gap-6 rounded-3xl p-4 sm:p-8">
      {checkout.holdExpiresAt ? (
        <HoldCountdown holdExpiresAt={checkout.holdExpiresAt} serverNow={checkout.serverNow} onExpire={expire} />
      ) : null}

      {checkout.askForEmail ? (
        <div className="grid gap-1.5">
          <label htmlFor="passenger-email" className="text-sm font-medium text-slate-300">
            Correo electrónico
          </label>
          <input
            id="passenger-email"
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
        </div>
      ) : null}

      <PaymentElement />

      {message ? (
        <p role="alert" className="rounded-2xl bg-rose-500/10 p-4 text-sm text-rose-200">
          {message}
        </p>
      ) : null}

      {phase === 'declined' ? (
        <Link href="/flights" className="press rounded-full border border-white/15 px-5 py-3 text-center text-sm font-medium">
          Volver a los vuelos
        </Link>
      ) : (
        <div className="grid gap-2">
          <button
            type="submit"
            disabled={!canPay}
            className="press rounded-full bg-sodium px-5 py-3 text-sm font-semibold text-ink disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sodium"
          >
            {phase === 'submitting' ? 'Procesando…' : `Pagar ${formatPrice(checkout.amountCents, checkout.currency)}`}
          </button>
          {online ? null : <p className="text-center text-xs text-slate-500">El pago necesita conexión.</p>}
          {checkout.askForEmail && !emailReady ? (
            <p className="text-center text-xs text-slate-500">Escribe tu correo para continuar.</p>
          ) : null}
        </div>
      )}
    </form>
  )
}
