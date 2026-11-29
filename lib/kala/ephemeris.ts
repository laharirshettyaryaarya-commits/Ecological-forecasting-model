export const PLANETS = [
  { name: 'Sun', command: '10', key: 'sun' },
  { name: 'Moon', command: '301', key: 'moon' },
  { name: 'Mercury', command: '199', key: 'mercury' },
  { name: 'Venus', command: '299', key: 'venus' },
  { name: 'Mars', command: '499', key: 'mars' },
  { name: 'Jupiter', command: '599', key: 'jupiter' },
  { name: 'Saturn', command: '699', key: 'saturn' },
  { name: 'Uranus', command: '799', key: 'uranus' },
  { name: 'Neptune', command: '899', key: 'neptune' },
] as const

export type PlanetPosition = { name: string; longitudeDeg: number; latitudeDeg: number; distanceAu: number; source: 'NASA JPL Horizons' }

function nextDay(date: string) {
  const next = new Date(`${date}T00:00:00.000Z`)
  next.setUTCDate(next.getUTCDate() + 1)
  return next.toISOString().slice(0, 10)
}

function queryUrl(command: string, start: string, stop: string) {
  const params = new URLSearchParams({
    format: 'json', COMMAND: `'${command}'`, OBJ_DATA: 'NO', MAKE_EPHEM: 'YES', EPHEM_TYPE: 'VECTORS', CENTER: '500@399',
    START_TIME: `'${start}'`, STOP_TIME: `'${stop}'`, STEP_SIZE: "'1 d'", VEC_TABLE: '2', VEC_CORR: 'NONE', REF_PLANE: 'ECLIPTIC', OUT_UNITS: 'AU-D', CSV_FORMAT: 'YES',
  })
  return `https://ssd.jpl.nasa.gov/api/horizons.api?${params.toString()}`
}

async function requestHorizons(command: string, start: string, stop: string, timeoutMs: number) {
  const url = queryUrl(command, start, stop)
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const response = await fetch(url, { signal: AbortSignal.timeout(timeoutMs), next: { revalidate: 21600 } })
    if (response.ok) return await response.json() as { result?: string; error?: string }
    if (![429, 502, 503, 504].includes(response.status) || attempt === 2) throw new Error(`NASA JPL Horizons request failed (${response.status}).`)
    await new Promise((resolve) => setTimeout(resolve, 1200 * (attempt + 1)))
  }
  throw new Error('NASA JPL Horizons is temporarily unavailable.')
}

function parseVector(result: string) {
  const section = result.split('$$SOE')[1]?.split('$$EOE')[0]
  if (!section) throw new Error('NASA Horizons did not return a vector for that date.')
  const line = section.split(/\r?\n/).map((entry) => entry.trim()).find((entry) => entry && !entry.startsWith('!'))
  if (!line) throw new Error('NASA Horizons returned an empty ephemeris.')
  const values = line.split(',').map((entry) => entry.trim())
  const x = Number(values[2])
  const y = Number(values[3])
  const z = Number(values[4])
  if (![x, y, z].every(Number.isFinite)) throw new Error('NASA Horizons returned an unreadable vector.')
  const distanceAu = Math.sqrt(x * x + y * y + z * z)
  return { longitudeDeg: (Math.atan2(y, x) * 180 / Math.PI + 360) % 360, latitudeDeg: Math.atan2(z, Math.hypot(x, y)) * 180 / Math.PI, distanceAu }
}

const requestSpacing = () => new Promise((resolve) => setTimeout(resolve, 700))

export async function fetchPlanetPositions(date: string): Promise<PlanetPosition[]> {
  const positions: PlanetPosition[] = []
  for (let index = 0; index < PLANETS.length; index += 1) {
    const planet = PLANETS[index]
    const payload = await requestHorizons(planet.command, date, nextDay(date), 20_000)
    if (!payload.result) throw new Error(payload.error ?? `No ephemeris data for ${planet.name}.`)
    positions.push({ name: planet.name, ...parseVector(payload.result), source: 'NASA JPL Horizons' })
    if (index < PLANETS.length - 1) await requestSpacing()
  }
  return positions
}

export async function fetchPlanetarySeries(start: string, days: number): Promise<Map<string, number[]>> {
  const stop = new Date(`${start}T00:00:00.000Z`)
  stop.setUTCDate(stop.getUTCDate() + days + 1)
  const stopDate = stop.toISOString().slice(0, 10)
  const series: Array<readonly [string, number[]]> = []
  for (let index = 0; index < PLANETS.length; index += 1) {
    const planet = PLANETS[index]
    const payload = await requestHorizons(planet.command, start, stopDate, 25_000)
    if (!payload.result) throw new Error(payload.error ?? `No ephemeris series for ${planet.name}.`)
    const section = payload.result.split('$$SOE')[1]?.split('$$EOE')[0]
    if (!section) throw new Error(`NASA Horizons returned no ${planet.name} series.`)
    const rows = section.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
    series.push([planet.key, rows.map((line) => {
      const values = line.split(',').map((entry) => entry.trim())
      const x = Number(values[2])
      const y = Number(values[3])
      if (!Number.isFinite(x) || !Number.isFinite(y)) return 0
      return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360
    })])
    if (index < PLANETS.length - 1) await requestSpacing()
  }
  return new Map(series)
}

export function meanLunarNodes(date: string) {
  const centuries = (Date.parse(`${date}T00:00:00Z`) - Date.UTC(2000, 0, 1, 12)) / (36525 * 86400000)
  const longitudeDeg = ((125.04452 - 1934.136261 * centuries + 0.0020708 * centuries ** 2 + centuries ** 3 / 450000) % 360 + 360) % 360
  return [
    { name: 'Rahu (mean ascending lunar node)', longitudeDeg, derived: true },
    { name: 'Ketu (opposite node)', longitudeDeg: (longitudeDeg + 180) % 360, derived: true },
  ]
}
