'use client'

import { useSyncExternalStore } from 'react'
import { createOnlineStore } from './online-store'

// Created lazily: `window` does not exist during server rendering.
let store: ReturnType<typeof createOnlineStore> | undefined

function getStore() {
  store ??= createOnlineStore(window)
  return store
}

const subscribe = (onChange: () => void) => getStore().subscribe(onChange)
const getSnapshot = () => getStore().getSnapshot()
const getServerSnapshot = () => true

export function useOnlineStatus(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}
