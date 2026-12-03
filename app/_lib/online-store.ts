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
