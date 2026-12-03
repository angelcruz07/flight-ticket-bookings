import { describe, expect, test } from 'bun:test'
import { createOnlineStore, type OnlineWindow } from '@/app/_lib/online-store'

function fakeWindow(onLine: boolean) {
  const listeners = new Map<string, Set<() => void>>()
  const win: OnlineWindow & { navigator: { onLine: boolean }; fire(type: string): void; count(type: string): number } = {
    navigator: { onLine },
    addEventListener: (type, listener) => {
      if (!listeners.has(type)) listeners.set(type, new Set())
      listeners.get(type)!.add(listener)
    },
    removeEventListener: (type, listener) => void listeners.get(type)?.delete(listener),
    fire: (type) => listeners.get(type)?.forEach((listener) => listener()),
    count: (type) => listeners.get(type)?.size ?? 0
  }
  return win
}

describe('createOnlineStore', () => {
  test('reads the initial navigator.onLine value', () => {
    expect(createOnlineStore(fakeWindow(true)).getSnapshot()).toBe(true)
    expect(createOnlineStore(fakeWindow(false)).getSnapshot()).toBe(false)
  })

  test('follows offline and online events and notifies subscribers', () => {
    const win = fakeWindow(true)
    const store = createOnlineStore(win)
    let notified = 0
    store.subscribe(() => (notified += 1))

    win.navigator.onLine = false
    win.fire('offline')
    expect(store.getSnapshot()).toBe(false)

    win.navigator.onLine = true
    win.fire('online')
    expect(store.getSnapshot()).toBe(true)
    expect(notified).toBe(2)
  })

  test('unsubscribe removes the listeners', () => {
    const win = fakeWindow(true)
    const store = createOnlineStore(win)
    const unsubscribe = store.subscribe(() => {})
    expect(win.count('online')).toBe(1)
    expect(win.count('offline')).toBe(1)
    unsubscribe()
    expect(win.count('online')).toBe(0)
    expect(win.count('offline')).toBe(0)
  })

  test('server snapshot assumes online', () => {
    expect(createOnlineStore(fakeWindow(false)).getServerSnapshot()).toBe(true)
  })
})
