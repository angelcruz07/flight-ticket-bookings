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
    if (heldHere) return { label: 'Liberarlo', onClick: () => void runSeatAction('release', heldHere) }
    const stored = readHoldSnapshot(window.localStorage)
    if (stored) return { label: 'Ir al vuelo', onClick: () => router.push(`/flights/${stored.flightId}`) }
    return undefined
  }

  function handleExpire() {
    clearHoldSnapshot(window.localStorage)
    toast({ tone: 'warning', title: 'Tu reserva expiró', description: 'El asiento volvió a estar disponible.' })
    router.refresh()
  }

  return (
    <div
      className={`grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem] lg:pb-0 ${
        hold
          ? 'pb-[calc(5.5rem+env(safe-area-inset-bottom))]'
          : 'pb-4'
      }`}
    >
      <section aria-label="Mapa de asientos" className="glass-panel min-w-0 rounded-3xl px-2 py-5 sm:p-8">
        <div className="px-2 text-center sm:px-0">
          <h2 className="text-xl font-semibold tracking-tight text-white">Elige tu asiento</h2>
          <p className="mt-1 text-sm text-pretty text-slate-400">
            {flight.origin} a {flight.destination}
          </p>
        </div>

        <div className="mt-6 overflow-x-auto overscroll-x-contain sm:mt-8 sm:overflow-visible">
          <div className="relative mx-auto w-full min-w-[16.75rem] max-w-[22rem] rounded-t-[4.5rem] rounded-b-3xl border border-white/10 bg-gradient-to-b from-white/[0.07] to-white/[0.02] px-2 pt-14 pb-6 sm:w-fit sm:max-w-none sm:min-w-0 sm:rounded-t-[8rem] sm:px-9 sm:pt-16 sm:pb-8">
          <div aria-hidden className="absolute inset-x-0 top-5 flex flex-col items-center gap-2 sm:top-6">
            <span className="h-1.5 w-16 rounded-full bg-sodium/25 sm:w-20" />
            <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-slate-600">Frente</span>
          </div>

          <div
            aria-hidden
            className="cabin-grid mb-3 text-center font-mono text-[10px] text-slate-500"
          >
            {LEFT_COLUMNS.map((column) => (
              <span key={column}>{column}</span>
            ))}
            <span />
            {RIGHT_COLUMNS.map((column) => (
              <span key={column}>{column}</span>
            ))}
          </div>

          <ol className="grid gap-1.5 sm:gap-2">
            {groupByRow(seats).map(({ row, seats: bySeat }) => (
              <li
                key={row}
                role="group"
                aria-label={`Fila ${row}`}
                style={{ '--row': row } as React.CSSProperties}
                className="cabin-grid seat-row items-center"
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
        </div>

        <div className="mt-6 sm:mt-8">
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
      <div key={seat.id} className="flex min-w-0 justify-center">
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
