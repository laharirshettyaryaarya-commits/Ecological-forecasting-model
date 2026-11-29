export type CsvDocument = { headers: string[]; rows: string[][] }

export function parseCsv(source: string): CsvDocument {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let inQuotes = false

  for (let index = 0; index < source.length; index += 1) {
    const character = source[index]
    if (inQuotes) {
      if (character === '"' && source[index + 1] === '"') {
        field += '"'
        index += 1
      } else if (character === '"') {
        inQuotes = false
      } else {
        field += character
      }
      continue
    }
    if (character === '"' && field.length === 0) inQuotes = true
    else if (character === ',') {
      row.push(field)
      field = ''
    } else if (character === '\n' || character === '\r') {
      if (character === '\r' && source[index + 1] === '\n') index += 1
      row.push(field)
      if (row.some((value) => value.trim() !== '')) rows.push(row)
      row = []
      field = ''
    } else field += character
  }

  if (inQuotes) throw new Error('The CSV has an unclosed quoted field.')
  row.push(field)
  if (row.some((value) => value.trim() !== '')) rows.push(row)
  if (rows.length < 2) throw new Error('Add a CSV header and at least one observation row.')

  const headers = rows[0].map((value, index) => value.trim().replace(/^\uFEFF/, '') || `column_${index + 1}`)
  if (headers.length > 100) throw new Error('CSV files can contain up to 100 columns.')
  if (new Set(headers.map((header) => normalizeHeader(header))).size !== headers.length) throw new Error('CSV headers must be unique after normalization.')

  const normalizedRows = rows.slice(1).map((values) => {
    if (values.length > headers.length) throw new Error('A row contains more values than the header.')
    return Array.from({ length: headers.length }, (_, index) => values[index]?.trim() ?? '')
  })

  return { headers, rows: normalizedRows }
}

export function normalizeHeader(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]+/g, '').replace(/_+/g, '_').replace(/^_|_$/g, '')
}

const aliases: Record<string, string> = {
  datetime: 'date', timestamp: 'date', observation_date: 'date', time: 'date', day: 'date',
  station: 'location', station_name: 'location', city: 'location', district: 'location', node: 'location', site: 'location',
  lat: 'latitude', lon: 'longitude', lng: 'longitude',
  rainfall: 'precipitation_mm', rainfall_mm: 'precipitation_mm', rain_mm: 'precipitation_mm', precipitation: 'precipitation_mm', precipitation_mm_day: 'precipitation_mm', prectotcorr: 'precipitation_mm',
  temp: 'temperature_c', temp_c: 'temperature_c', t2m: 'temperature_c', t2m_c: 'temperature_c', air_temperature: 'temperature_c',
  relative_humidity: 'humidity_pct', humidity: 'humidity_pct', rh2m: 'humidity_pct',
  tide: 'tide_m', tide_height: 'tide_m', sea_level: 'tide_m', sea_surface_temperature: 'sst_c', sea_surface_temp_c: 'sst_c', sst: 'sst_c', sst_c: 'sst_c',
  soil_moisture: 'soil_moisture_pct', soil_moisture_percent: 'soil_moisture_pct', crop_yield: 'yield_t_ha', yield: 'yield_t_ha',
  sun_longitude: 'sun_longitude_deg', moon_longitude: 'moon_longitude_deg', mercury_longitude: 'mercury_longitude_deg', venus_longitude: 'venus_longitude_deg', mars_longitude: 'mars_longitude_deg', jupiter_longitude: 'jupiter_longitude_deg', saturn_longitude: 'saturn_longitude_deg',
}

export function canonicalHeader(value: string) {
  const normalized = normalizeHeader(value)
  return aliases[normalized] ?? normalized
}

export function parseObservationDate(value: string) {
  const trimmed = value.trim()
  if (!trimmed) return null
  const normalized = /^\d{8}$/.test(trimmed) ? `${trimmed.slice(0, 4)}-${trimmed.slice(4, 6)}-${trimmed.slice(6, 8)}` : trimmed
  const dateValue = new Date(normalized)
  if (!Number.isFinite(dateValue.getTime())) return null
  return dateValue.toISOString().slice(0, 10)
}

export function numericValue(value: string | undefined) {
  if (!value || value.trim() === '' || value.trim() === '-999' || value.trim().toLowerCase() === 'nan') return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}
