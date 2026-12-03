'use client'

import { CheckCircleIcon, WarningCircleIcon } from '@phosphor-icons/react'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { createConnectionWatcher } from '@/app/_lib/online-store'
import { retryWithBackoff } from '@/app/_lib/retry-with-backoff'
import type { BookingStatusDTO } from '@/src/booking/interface-adapters/controllers/get-booking-status.controller'
import { getBookingStatusAction } from '../[bookingId]/actions'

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
    return (
      <Panel
        icon={<CheckCircleIcon aria-hidden weight="duotone" size={44} className="text-signal" />}
        title="Booking confirmed"
        description={`Seat ${booking.seatLabel} on flight ${booking.flightCode} is yours.`}
      />
    )
  }

  if (booking.status === 'FAILED' || booking.status === 'EXPIRED') {
    return (
      <Panel
        icon={<WarningCircleIcon aria-hidden weight="duotone" size={44} className="text-rose-300" />}
        title="Payment did not go through"
        description="Your card was not charged for this seat, or the charge will be reviewed. Pick a seat to try again."
      />
    )
  }

  return (
    <div role="status" aria-live="polite" className="glass-panel grid gap-3 rounded-3xl p-10 text-center">
      <span aria-hidden className="mx-auto size-8 animate-spin rounded-full border-2 border-white/15 border-t-sodium" />
      <h1 className="text-xl font-semibold text-white">Confirming your payment</h1>
      <p className="text-sm text-slate-400">
        {gaveUp
          ? 'This is taking longer than usual. You can leave this page: we will confirm the seat as soon as the payment clears.'
          : 'This usually takes a few seconds.'}
      </p>
    </div>
  )
}

function Panel({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <section role="status" className="glass-panel grid gap-4 rounded-3xl p-10 text-center">
      <div className="mx-auto">{icon}</div>
      <h1 className="text-xl font-semibold text-white">{title}</h1>
      <p className="mx-auto max-w-sm text-sm text-slate-400">{description}</p>
      <Link
        href="/flights"
        className="press mx-auto mt-2 rounded-full bg-sodium px-6 py-3 text-sm font-semibold text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sodium"
      >
        Back to flights
      </Link>
    </section>
  )
}
