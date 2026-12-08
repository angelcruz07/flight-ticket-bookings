export function SeatMapSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Cargando asientos"
      className="grid min-w-0 items-start gap-6 pb-4 lg:grid-cols-[minmax(0,1fr)_21rem] lg:pb-0"
    >
      <div className="glass-panel min-w-0 rounded-3xl px-2 py-5 sm:p-8">
        <div className="mx-auto h-5 w-40 animate-pulse rounded bg-white/10" />
        <div className="mt-6 overflow-x-auto sm:mt-8 sm:overflow-visible">
          <div className="mx-auto w-full min-w-[16.75rem] max-w-[22rem] rounded-t-[4.5rem] rounded-b-3xl border border-white/10 px-2 pt-14 pb-6 sm:w-fit sm:max-w-none sm:min-w-0 sm:rounded-t-[8rem] sm:px-9 sm:pt-16 sm:pb-8">
            <div className="grid gap-1.5 sm:gap-2">
              {Array.from({ length: 5 }, (_, row) => (
                <div key={row} className="cabin-grid">
                  {Array.from({ length: 7 }, (_, column) =>
                    column === 3 ? (
                      <span key={column} />
                    ) : (
                      <div key={column} className="aspect-square w-full max-w-12 animate-pulse rounded-t-xl rounded-b-md bg-white/5 sm:size-12 sm:max-w-none" />
                    )
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="glass-panel hold-dock h-24 animate-pulse lg:h-56 lg:rounded-3xl" />
    </div>
  )
}
