export function FlightListSkeleton() {
  return (
    <ul aria-busy="true" aria-label="Cargando vuelos" className="grid gap-4">
      {Array.from({ length: 4 }, (_, index) => (
        <li key={index} className="glass-panel h-[148px] animate-pulse rounded-2xl" />
      ))}
    </ul>
  )
}
