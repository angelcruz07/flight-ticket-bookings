'use client'

import { Elements } from '@stripe/react-stripe-js'
import { loadStripe, type Appearance } from '@stripe/stripe-js'
import type { CheckoutDTO } from '@/src/booking/interface-adapters/controllers/get-checkout.controller'
import { PaymentForm } from './payment-form'
import { PaymentSummary } from './payment-summary'

// Created once per page load, outside render, as Stripe recommends.
const publishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
const stripePromise = publishableKey ? loadStripe(publishableKey) : null

// Matches the ink-navy and sodium-amber look of the rest of the app.
const appearance: Appearance = {
  theme: 'night',
  variables: {
    colorPrimary: '#f5a524',
    colorBackground: '#0d1424',
    colorText: '#e2e8f0',
    colorDanger: '#fb7185',
    borderRadius: '12px',
    fontFamily: 'ui-sans-serif, system-ui, sans-serif'
  }
}

export function CheckoutForm({ checkout }: { checkout: CheckoutDTO }) {
  if (!stripePromise) {
    return (
      <section className="glass-panel rounded-3xl p-6 text-center text-pretty text-slate-400 sm:p-10">
        Los pagos no están configurados en este entorno.
      </section>
    )
  }

  return (
    <div className="grid gap-6">
      <PaymentSummary checkout={checkout} />
      <Elements stripe={stripePromise} options={{ clientSecret: checkout.clientSecret, appearance, locale: 'es' }}>
        <PaymentForm checkout={checkout} />
      </Elements>
    </div>
  )
}
