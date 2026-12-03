export interface OnlineWindow {
  navigator: { onLine: boolean }
  addEventListener(type: 'online' | 'offline', listener: () => void): void
  removeEventListener(type: 'online' | 'offline', listener: () => void): void
}

// Framework-free store shaped for useSyncExternalStore.
export function createOnlineStore(win: OnlineWindow) {
  return {
    subscribe(onChange: () => void): () => void {
      win.addEventListener('online', onChange)
      win.addEventListener('offline', onChange)
      return () => {
        win.removeEventListener('online', onChange)
        win.removeEventListener('offline', onChange)
      }
    },
    getSnapshot: (): boolean => win.navigator.onLine,
    // Server render and hydration assume online so the banner never flashes on first paint.
    getServerSnapshot: (): boolean => true
  }
}

// Adapter for retryWithBackoff: lets a pending retry wait for the browser to come back online.
export function createConnectionWatcher(win: OnlineWindow) {
  return {
    isOnline: (): boolean => win.navigator.onLine,
    whenOnline: (): Promise<void> =>
      win.navigator.onLine
        ? Promise.resolve()
        : new Promise<void>((resolve) => {
            const onOnline = () => {
              win.removeEventListener('online', onOnline)
              resolve()
            }
            win.addEventListener('online', onOnline)
          })
  }
}
