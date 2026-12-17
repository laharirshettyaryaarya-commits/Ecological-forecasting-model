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

export type PlanetPosition = { name: string; longitudeDeg: number; latitudeDeg: number; distanceAu: number; rightAscensionDeg: number; declinationDeg: number; dailyMotionDeg: number | null; source: 'NASA JPL Horizons' }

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

async function requestHorizons(command: string, start: string, stop: string, timeoutMs: number, deadlineSignal?: AbortSignal) {
  const url = queryUrl(command, start, stop)
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const timeoutSignal = AbortSignal.timeout(timeoutMs)
    const signal = deadlineSignal ? AbortSignal.any([deadlineSignal, timeoutSignal]) : timeoutSignal
    const response = await fetch(url, { signal, next: { revalidate: 21600 } })
    if (response.ok) return await response.json() as { result?: string; error?: string }
    if (![429, 502, 503, 504].includes(response.status) || attempt === 2) throw new Error(`NASA JPL Horizons request failed (${response.status}).`)
    await new Promise((resolve) => setTimeout(resolve, 1200 * (attempt + 1)))
  }
  throw new Error('NASA JPL Horizons is temporarily unavailable.')
}

function parseVectors(result: string) {
  const section = result.split('$$SOE')[1]?.split('$$EOE')[0]
  if (!section) throw new Error('NASA Horizons did not return vectors for that date.')
  const lines = section.split(/\r?\n/).map((entry) => entry.trim()).filter((entry) => entry && !entry.startsWith('!'))
  if (!lines.length) throw new Error('NASA Horizons returned an empty ephemeris.')
  return lines.map((line) => {
    const values = line.split(',').map((entry) => entry.trim())
    const x = Number(values[2])
    const y = Number(values[3])
    const z = Number(values[4])
    if (![x, y, z].every(Number.isFinite)) throw new Error('NASA Horizons returned an unreadable vector.')
    const longitudeDeg = (Math.atan2(y, x) * 180 / Math.PI + 360) % 360
    const latitudeDeg = Math.atan2(z, Math.hypot(x, y)) * 180 / Math.PI
    const obliquity = 23.4392911 * Math.PI / 180
    const equatorialY = y * Math.cos(obliquity) - z * Math.sin(obliquity)
    const equatorialZ = y * Math.sin(obliquity) + z * Math.cos(obliquity)
    return {
      longitudeDeg,
      latitudeDeg,
      distanceAu: Math.sqrt(x * x + y * y + z * z),
      rightAscensionDeg: (Math.atan2(equatorialY, x) * 180 / Math.PI + 360) % 360,
      declinationDeg: Math.atan2(equatorialZ, Math.hypot(x, equatorialY)) * 180 / Math.PI,
    }
  })
}

function signedAngularChange(from: number, to: number) {
  return ((to - from + 540) % 360) - 180
}

const requestSpacing = () => new Promise((resolve) => setTimeout(resolve, 700))

export async function fetchPlanetPositions(date: string): Promise<PlanetPosition[]> {
  const positions: PlanetPosition[] = []
  for (let index = 0; index < PLANETS.length; index += 1) {
    const planet = PLANETS[index]
    const dayAfterNext = nextDay(nextDay(date))
    const payload = await requestHorizons(planet.command, date, dayAfterNext, 20_000)
    if (!payload.result) throw new Error(payload.error ?? `No ephemeris data for ${planet.name}.`)
    const vectors = parseVectors(payload.result)
    const current = vectors[0]
    const tomorrow = vectors[1]
    if (!current) throw new Error(`NASA Horizons returned no ${planet.name} position for the selected date.`)
    positions.push({
      name: planet.name,
      ...current,
      dailyMotionDeg: tomorrow ? signedAngularChange(current.longitudeDeg, tomorrow.longitudeDeg) : null,
      source: 'NASA JPL Horizons',
    })
    if (index < PLANETS.length - 1) await requestSpacing()
  }
  return positions
}

export async function fetchPlanetarySeries(start: string, days: number, deadlineMs = 20_000): Promise<Map<string, number[]>> {
  const stop = new Date(`${start}T00:00:00.000Z`)
  stop.setUTCDate(stop.getUTCDate() + days + 1)
  const stopDate = stop.toISOString().slice(0, 10)
  const deadlineSignal = AbortSignal.timeout(deadlineMs)
  const series: Array<readonly [string, number[]]> = []
  for (let index = 0; index < PLANETS.length; index += 3) {
    const batch = await Promise.all(PLANETS.slice(index, index + 3).map(async (planet) => {
      const payload = await requestHorizons(planet.command, start, stopDate, 25_000, deadlineSignal)
      if (!payload.result) throw new Error(payload.error ?? `No ephemeris series for ${planet.name}.`)
      const section = payload.result.split('$$SOE')[1]?.split('$$EOE')[0]
      if (!section) throw new Error(`NASA Horizons returned no ${planet.name} series.`)
      const rows = section.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
      return [planet.key, rows.map((line) => {
        const values = line.split(',').map((entry) => entry.trim())
        const x = Number(values[2])
        const y = Number(values[3])
        if (!Number.isFinite(x) || !Number.isFinite(y)) return 0
        return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360
      })] as const
    }))
    series.push(...batch)
    if (index + 3 < PLANETS.length) await requestSpacing()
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
