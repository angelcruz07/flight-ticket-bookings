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
import { revertPaymentAction, startPaymentAction } from '../[bookingId]/actions'

type Phase = 'idle' | 'submitting' | 'expired' | 'declined'

export function PaymentForm({ checkout }: { checkout: CheckoutDTO }) {
  const stripe = useStripe()
  const elements = useElements()
  const router = useRouter()
  const online = useOnlineStatus()
  const { toast } = useToast()
  const [phase, setPhase] = useState<Phase>('idle')
  const [message, setMessage] = useState<string | null>(null)

  const canPay = Boolean(stripe && elements) && online && phase === 'idle'

  function expire() {
    setPhase('expired')
    setMessage(null)
    toast({ tone: 'warning', title: 'Your hold expired', description: 'The seat is open to everyone again.' })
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
      toast({ tone: 'error', title: 'Could not reach the server', description: 'Your seat stays locked while we retry.' })
    }
  }

  async function handleConfirmError(error: StripeError) {
    if (error.type === 'card_error') {
      setPhase('declined')
      setMessage(error.message ?? 'Your card was declined.')
      toast({ tone: 'error', title: 'Payment declined', description: 'The seat is being released.' })
      return
    }
    setMessage(error.message ?? 'The payment could not be completed.')
    toast({ tone: 'warning', title: 'Payment not completed', description: 'Your seat is still held. Try again.' })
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
      // Validate the form and collect wallet data BEFORE touching the seat state.
      const submitted = await elements.submit()
      if (submitted.error) {
        setMessage(submitted.error.message ?? 'Check your payment details and try again.')
        setPhase('idle')
        return
      }

      const start = await startPaymentAction(checkout.bookingId)
      if (!start.ok) {
        if (start.code === 'UNAUTHENTICATED') return router.push('/auth/sign-in')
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
      setMessage('We lost the connection. Your seat is still held, please try again.')
      if (started) await revert()
      setPhase((current) => (current === 'expired' ? current : 'idle'))
    }
  }

  if (phase === 'expired') {
    return (
      <section className="glass-panel grid gap-4 rounded-3xl p-8 text-center">
        <h2 className="text-lg font-semibold text-white">Your seat hold ran out</h2>
        <p className="text-sm text-slate-400">The seat was released. Pick a seat again to start over.</p>
        <Link href="/flights" className="press mx-auto rounded-full bg-sodium px-6 py-3 text-sm font-semibold text-ink">
          Back to flights
        </Link>
      </section>
    )
  }

  return (
    <form onSubmit={handleSubmit} aria-label="Payment" className="glass-panel grid gap-6 rounded-3xl p-6 sm:p-8">
      {checkout.holdExpiresAt ? (
        <HoldCountdown holdExpiresAt={checkout.holdExpiresAt} serverNow={checkout.serverNow} onExpire={expire} />
      ) : null}

      <PaymentElement />

      {message ? (
        <p role="alert" className="rounded-2xl bg-rose-500/10 p-4 text-sm text-rose-200">
          {message}
        </p>
      ) : null}

      {phase === 'declined' ? (
        <Link href="/flights" className="press rounded-full border border-white/15 px-5 py-3 text-center text-sm font-medium">
          Back to flights
        </Link>
      ) : (
        <div className="grid gap-2">
          <button
            type="submit"
            disabled={!canPay}
            className="press rounded-full bg-sodium px-5 py-3 text-sm font-semibold text-ink disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sodium"
          >
            {phase === 'submitting' ? 'Processing...' : `Pay ${formatPrice(checkout.amountCents, checkout.currency)}`}
          </button>
          {online ? null : <p className="text-center text-xs text-slate-500">Payment needs a connection.</p>}
        </div>
      )}
    </form>
  )
}
