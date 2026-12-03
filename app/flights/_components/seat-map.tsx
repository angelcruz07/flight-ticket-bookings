'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { useToast } from '@/app/_components/toast-context'
import { describeOutcome, type SeatAction, type SeatOutcome } from '@/app/_lib/hold-outcome'
import { clearHoldSnapshot, readHoldSnapshot, writeHoldSnapshot } from '@/app/_lib/local-snapshot'
import { createConnectionWatcher } from '@/app/_lib/online-store'
import { reconcileHold } from '@/app/_lib/reconcile-hold'
import { retryWithBackoff } from '@/app/_lib/retry-with-backoff'
import { toSeatViewModel } from '@/app/_lib/seat-view-model'
import { useOnlineStatus } from '@/app/_lib/use-online-status'
import type { ActionResult } from '@/src/booking/interface-adapters/action-result'
import type { HoldDTO } from '@/src/booking/interface-adapters/controllers/hold-seat.controller'
import type { SeatViewDTO } from '@/src/booking/interface-adapters/controllers/get-seat-map.controller'
import { holdSeatAction, releaseHoldAction } from '../[flightId]/actions'
import { HoldPanel } from './hold-panel'
import { SeatButton } from './seat-button'
import { SeatLegend } from './seat-legend'

export interface SeatMapFlight {
  id: string
  code: string
  origin: string
  destination: string
  priceCents: number
  currency: string
}

interface SeatMapProps {
  flight: SeatMapFlight
  seats: SeatViewDTO[]
  serverNow: string
}

const LEFT_COLUMNS = ['A', 'B', 'C']
const RIGHT_COLUMNS = ['D', 'E', 'F']

function groupByRow(seats: SeatViewDTO[]): Array<{ row: number; seats: Map<string, SeatViewDTO> }> {
  const rows = new Map<number, Map<string, SeatViewDTO>>()
  for (const seat of seats) {
    if (!rows.has(seat.row)) rows.set(seat.row, new Map())
    rows.get(seat.row)!.set(seat.column, seat)
  }
  return [...rows.entries()].sort(([a], [b]) => a - b).map(([row, bySeat]) => ({ row, seats: bySeat }))
}

export function SeatMap({ flight, seats, serverNow }: SeatMapProps) {
  const router = useRouter()
  const online = useOnlineStatus()
  const { toast } = useToast()
  const [busySeatId, setBusySeatId] = useState<string | null>(null)

  // The server is the only authority on holds; the stored snapshot is just a hint.
  const { hold } = reconcileHold(null, flight.id, seats)

  // Whenever the server sends fresh seats, confirm or discard the stored hold hint.
  useEffect(() => {
    const result = reconcileHold(readHoldSnapshot(window.localStorage), flight.id, seats)
    if (result.storage === 'clear') clearHoldSnapshot(window.localStorage)
  }, [flight.id, seats])

  // Coming back online: the server decides what is still true.
  const wasOnline = useRef(online)
  useEffect(() => {
    if (online && !wasOnline.current) router.refresh()
    wasOnline.current = online
  }, [online, router])

  async function runSeatAction(action: SeatAction, seat: SeatViewDTO) {
    if (busySeatId) return

    const feedbackFor = (outcome: SeatOutcome) => {
      const feedback = describeOutcome(action, outcome)
      if (feedback.toast) {
        const { action: toastAction, ...content } = feedback.toast
        toast({
          ...content,
          action: toastAction === 'release-current-hold' ? releaseCurrentHoldAction() : undefined
        })
      }
      if (feedback.redirectTo) router.push(feedback.redirectTo)
    }

    if (!online) {
      feedbackFor({ kind: 'offline' })
      return
    }

    setBusySeatId(seat.id)
    try {
      const result = await retryWithBackoff<ActionResult<HoldDTO | null>>(
        () => (action === 'hold' ? holdSeatAction(seat.id) : releaseHoldAction(seat.id)),
        { waitForOnline: createConnectionWatcher(window), onReconnect: () => router.refresh() }
      )
      // The server actions already refresh the route. A first hold may also create the guest session,
      // and that in-action refresh still renders with the old (cookie-less) request, so the new seat
      // would look taken by someone else. Refreshing once more here reads the new session cookie.
      if (result.ok) {
        if (action === 'hold') router.refresh()
        if (action === 'hold' && result.data && 'bookingId' in result.data) {
          writeHoldSnapshot(
            window.localStorage,
            {
              bookingId: result.data.bookingId,
              flightId: flight.id,
              seatLabel: seat.label,
              holdExpiresAt: result.data.holdExpiresAt
            },
            new Date()
          )
        } else if (action === 'release') {
          clearHoldSnapshot(window.localStorage)
        }
      }
      feedbackFor({ kind: 'result', result })
    } catch {
      feedbackFor({ kind: 'network-failure' })
    } finally {
      setBusySeatId(null)
    }
  }

  // The "already holding a seat" toast: release it here if it is on this flight, otherwise jump to its flight.
  function releaseCurrentHoldAction() {
    const heldHere = seats.find((seat) => seat.state === 'mine')
    if (heldHere) return { label: 'Release it', onClick: () => void runSeatAction('release', heldHere) }
    const stored = readHoldSnapshot(window.localStorage)
    if (stored) return { label: 'Go to it', onClick: () => router.push(`/flights/${stored.flightId}`) }
    return undefined
  }

  function handleExpire() {
    clearHoldSnapshot(window.localStorage)
    toast({ tone: 'warning', title: 'Your hold expired', description: 'The seat is open to everyone again.' })
    router.refresh()
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
      <section aria-label="Seat map" className="glass-panel rounded-3xl p-5 sm:p-8">
        <div className="text-center">
          <h2 className="text-xl font-semibold tracking-tight text-white">Choose your seat</h2>
          <p className="mt-1 text-sm text-slate-400">
            {flight.origin} to {flight.destination}
          </p>
        </div>

        <div className="relative mx-auto mt-8 w-fit rounded-t-[8rem] rounded-b-3xl border border-white/10 bg-gradient-to-b from-white/[0.07] to-white/[0.02] px-5 pt-16 pb-8 sm:px-9">
          <div aria-hidden className="absolute inset-x-0 top-6 flex flex-col items-center gap-2">
            <span className="h-1.5 w-20 rounded-full bg-sodium/25" />
            <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-slate-600">Front</span>
          </div>

          <div
            aria-hidden
            className="mb-3 grid grid-cols-[repeat(3,3rem)_1.5rem_repeat(3,3rem)] justify-center gap-x-1.5 text-center font-mono text-[10px] text-slate-500 sm:grid-cols-[repeat(3,3.5rem)_1.75rem_repeat(3,3.5rem)]"
          >
            {LEFT_COLUMNS.map((column) => (
              <span key={column}>{column}</span>
            ))}
            <span />
            {RIGHT_COLUMNS.map((column) => (
              <span key={column}>{column}</span>
            ))}
          </div>

          <ol className="grid gap-2">
            {groupByRow(seats).map(({ row, seats: bySeat }) => (
              <li
                key={row}
                role="group"
                aria-label={`Row ${row}`}
                style={{ '--row': row } as React.CSSProperties}
                className="seat-row grid grid-cols-[repeat(3,3rem)_1.5rem_repeat(3,3rem)] items-center justify-center gap-x-1.5 sm:grid-cols-[repeat(3,3.5rem)_1.75rem_repeat(3,3.5rem)]"
              >
                {LEFT_COLUMNS.map((column) => renderSeat(bySeat, column))}
                <span aria-hidden className="text-center font-mono text-[10px] text-slate-500">
                  {row}
                </span>
                {RIGHT_COLUMNS.map((column) => renderSeat(bySeat, column))}
              </li>
            ))}
          </ol>
        </div>

        <div className="mt-8">
          <SeatLegend />
        </div>
      </section>
      <HoldPanel
        flight={flight}
        hold={hold}
        serverNow={serverNow}
        online={online}
        busy={busySeatId !== null}
        onRelease={() =>
          hold &&
          void runSeatAction(
            'release',
            seats.find((seat) => seat.id === hold.seatId)!
          )
        }
        onExpire={handleExpire}
      />
    </div>
  )

  function renderSeat(bySeat: Map<string, SeatViewDTO>, column: string) {
    const seat = bySeat.get(column)
    if (!seat) return <span key={column} />
    const model = toSeatViewModel(seat)
    return (
      <div key={seat.id} className="flex justify-center">
        <SeatButton
          label={seat.label}
          model={model}
          disabled={!online || busySeatId !== null}
          busy={busySeatId === seat.id}
          onPress={() => void runSeatAction(seat.state === 'mine' ? 'release' : 'hold', seat)}
        />
      </div>
    )
  }
}
