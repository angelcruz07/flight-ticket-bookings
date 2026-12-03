'use server'

import { refresh } from 'next/cache'
import { bookingContainer } from '@/src/booking/di/container'
import type { ActionResult } from '@/src/booking/interface-adapters/action-result'
import type { HoldDTO } from '@/src/booking/interface-adapters/controllers/hold-seat.controller'

// Thin wrappers: validation, authorization and domain rules live behind the container.
// refresh() re-renders the dynamic seat map so every outcome shows fresh state.
export async function holdSeatAction(seatId: string): Promise<ActionResult<HoldDTO>> {
  const result = await bookingContainer.holdSeatController({ seatId })
  refresh()
  return result
}

export async function releaseHoldAction(seatId: string): Promise<ActionResult<null>> {
  const result = await bookingContainer.releaseHoldController({ seatId })
  refresh()
  return result
}
