export function CheckoutSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading checkout" className="grid gap-6">
      <div className="glass-panel h-[150px] animate-pulse rounded-3xl" />
      <div className="glass-panel h-[360px] animate-pulse rounded-3xl" />
    </div>
  )
}
