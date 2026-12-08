type Airport = {
  code: string
  name: string
  gradient: string
}

// Presentation only. Stored routes keep the city names from the catalog.
const AIRPORTS: Record<string, Airport> = {
  'Mexico City': {
    code: 'MEX',
    name: 'Ciudad de México',
    gradient: 'linear-gradient(165deg, #1c2438 0%, #3d4c68 48%, #c6a56a 100%)'
  },
  'New York': {
    code: 'JFK',
    name: 'Nueva York',
    gradient: 'linear-gradient(165deg, #141c33 0%, #2e456c 46%, #e0b56a 100%)'
  },
  Madrid: {
    code: 'MAD',
    name: 'Madrid',
    gradient: 'linear-gradient(165deg, #241816 0%, #6a4030 50%, #e7c27a 100%)'
  },
  'Buenos Aires': {
    code: 'EZE',
    name: 'Buenos Aires',
    gradient: 'linear-gradient(165deg, #1a1430 0%, #5a3d78 48%, #e7a0b4 100%)'
  },
  Bogota: {
    code: 'BOG',
    name: 'Bogotá',
    gradient: 'linear-gradient(165deg, #10241c 0%, #1f6a58 50%, #d7e38a 100%)'
  },
  Lima: {
    code: 'LIM',
    name: 'Lima',
    gradient: 'linear-gradient(165deg, #102028 0%, #1f6270 46%, #e6d2a8 100%)'
  },
  Santiago: {
    code: 'SCL',
    name: 'Santiago',
    gradient: 'linear-gradient(165deg, #1a140e 0%, #6a4a32 48%, #f0c48a 100%)'
  },
  'Sao Paulo': {
    code: 'GRU',
    name: 'São Paulo',
    gradient: 'linear-gradient(165deg, #10180f 0%, #2f6a3a 46%, #e2c15a 100%)'
  },
  'Los Angeles': {
    code: 'LAX',
    name: 'Los Ángeles',
    gradient: 'linear-gradient(165deg, #241018 0%, #8a3d4a 48%, #f0b07a 100%)'
  },
  Tokyo: {
    code: 'HND',
    name: 'Tokio',
    gradient: 'linear-gradient(165deg, #120820 0%, #3a2068 42%, #ff4d8d 100%)'
  }
}

const FALLBACK_GRADIENT =
  'linear-gradient(165deg, #141a2a 0%, #243044 50%, #8a7344 100%)'

function findAirport(city: string): Airport | undefined {
  const direct = AIRPORTS[city]
  if (direct) return direct
  const key = Object.keys(AIRPORTS).find(
    (name) => name.toLowerCase() === city.toLowerCase()
  )
  return key ? AIRPORTS[key] : undefined
}

export function airportCode(city: string): string {
  return findAirport(city)?.code ?? city.slice(0, 3).toUpperCase()
}

export function airportName(city: string): string {
  return findAirport(city)?.name ?? city
}

export function airportLabel(city: string): string {
  return `${airportCode(city)} · ${airportName(city)}`
}

export function airportGradient(city: string): string {
  return findAirport(city)?.gradient ?? FALLBACK_GRADIENT
}
