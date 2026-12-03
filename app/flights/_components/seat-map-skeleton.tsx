export function SeatMapSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading seats" className="glass-panel grid gap-3 rounded-3xl p-8">
      <div className="h-4 w-32 animate-pulse rounded bg-white/10" />
      <div className="grid grid-cols-6 gap-2">
        {Array.from({ length: 30 }, (_, index) => (
          <div key={index} className="h-10 animate-pulse rounded-lg bg-white/5" />
        ))}
      </div>
    </div>
  )
}
