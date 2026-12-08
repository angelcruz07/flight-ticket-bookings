'use client'

import { ClockCounterClockwiseIcon } from '@phosphor-icons/react'
import { useEffect, useSyncExternalStore } from 'react'
import {
  FLIGHTS_KEY,
  readFlightsSnapshot,
  writeFlightsSnapshot,
  type FlightSnapshotItem
} from '@/app/_lib/local-snapshot'
import { outdatedMarker } from '@/app/_lib/reconcile-hold'
import { useOnlineStatus } from '@/app/_lib/use-online-status'

const subscribeToStorage = (onChange: () => void) => {
  window.addEventListener('storage', onChange)
  return () => window.removeEventListener('storage', onChange)
}
const readRaw = () => window.localStorage.getItem(FLIGHTS_KEY)
const readRawOnServer = () => null

// Saves the catalog whenever it renders online, and flags it as possibly outdated once the connection drops.
// Renders nothing while online.
export function FlightSnapshotWriter({ flights }: { flights: FlightSnapshotItem[] }) {
  const online = useOnlineStatus()
  const raw = useSyncExternalStore(subscribeToStorage, readRaw, readRawOnServer)

  useEffect(() => {
    if (online) writeFlightsSnapshot(window.localStorage, flights, new Date())
  }, [flights, online])

  const marker = outdatedMarker(
    readFlightsSnapshot({ getItem: () => raw, setItem: () => {}, removeItem: () => {} }),
    online
  )
  if (!marker) return null

  return (
    <p
      role="status"
      className="mb-4 flex items-center gap-2 rounded-full border border-sodium/30 bg-sodium/10 px-4 py-2 text-sm text-sodium-soft"
    >
      <ClockCounterClockwiseIcon aria-hidden weight="duotone" size={18} />
      {marker}. Los precios y horarios pueden estar desactualizados hasta que vuelvas a conectarte.
    </p>
  )
}
