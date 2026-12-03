export function SeatMapSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading seats"
      className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]"
    >
      <div className="glass-panel rounded-3xl p-5 sm:p-8">
        <div className="mx-auto h-5 w-40 animate-pulse rounded bg-white/10" />
        <div className="mx-auto mt-8 grid w-fit gap-2 rounded-t-[8rem] rounded-b-3xl border border-white/10 px-9 pt-16 pb-8">
          {Array.from({ length: 5 }, (_, row) => (
            <div
              key={row}
              className="grid grid-cols-[repeat(3,3rem)_1.5rem_repeat(3,3rem)] gap-x-1.5 sm:grid-cols-[repeat(3,3.5rem)_1.75rem_repeat(3,3.5rem)]"
            >
              {Array.from({ length: 7 }, (_, column) =>
                column === 3 ? (
                  <span key={column} />
                ) : (
                  <div key={column} className="h-11 animate-pulse rounded-t-xl rounded-b-md bg-white/5 sm:h-12" />
                )
              )}
            </div>
          ))}
        </div>
      </div>
      <div className="glass-panel h-56 animate-pulse rounded-3xl" />
    </div>
  )
}
