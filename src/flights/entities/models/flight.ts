export type Flight = {
  id: string
  code: string
  origin: string
  destination: string
  departsAt: Date
  arrivesAt: Date
  priceCents: number
  currency: string
}
