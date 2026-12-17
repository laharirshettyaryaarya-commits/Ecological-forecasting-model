import { NextRequest, NextResponse } from 'next/server'
import { isSameOriginRequest } from '@/lib/kala/request-origin'

export const runtime = 'nodejs'
export const maxDuration = 30

const responseHeaders = { 'Cache-Control': 'no-store, max-age=0' }

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: responseHeaders })
}

function validCoordinates(latitude: unknown, longitude: unknown): latitude is number {
  return typeof latitude === 'number' && Number.isFinite(latitude) && latitude >= -90 && latitude <= 90
    && typeof longitude === 'number' && Number.isFinite(longitude) && longitude >= -180 && longitude <= 180
}

function validTimezone(value: unknown): value is string {
  if (typeof value !== 'string' || value.length < 1 || value.length > 64) return false
  try {
    new Intl.DateTimeFormat('en', { timeZone: value })
    return true
  } catch {
    return false
  }
}

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) return errorResponse('Cross-origin weather requests are not allowed.', 403)
  const declaredSize = Number(request.headers.get('content-length') ?? 0)
  if (declaredSize > 8_000) return errorResponse('Weather request is too large.', 413)

  const body = await request.json().catch(() => null) as Record<string, unknown> | null
  if (!body || typeof body !== 'object' || Array.isArray(body)) return errorResponse('Provide a valid weather request.', 400)

  try {
    if (body.action === 'search') {
      const query = typeof body.query === 'string' ? body.query.trim() : ''
      if (query.length < 2 || query.length > 120) return errorResponse('Enter a city or district name between 2 and 120 characters.', 400)
      const params = new URLSearchParams({ name: query, count: '1', language: 'en', format: 'json' })
      const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${params}`, {
        cache: 'no-store', signal: AbortSignal.timeout(15_000),
      })
      if (!response.ok) return errorResponse('Location search is temporarily unavailable. Try again shortly.', 502)
      return NextResponse.json(await response.json(), { headers: responseHeaders })
    }

    if (body.action === 'forecast') {
      if (!validCoordinates(body.latitude, body.longitude) || !validTimezone(body.timezone)) {
        return errorResponse('Provide valid coordinates and a supported time zone.', 400)
      }
      const weatherParams = new URLSearchParams({
        latitude: String(body.latitude), longitude: String(body.longitude), timezone: body.timezone,
        forecast_days: '7', wind_speed_unit: 'kmh',
        hourly: 'temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m,precipitation_probability,weather_code',
        daily: 'precipitation_sum,precipitation_probability_max,wind_gusts_10m_max,snowfall_sum,weather_code',
      })
      const marineParams = new URLSearchParams({
        latitude: String(body.latitude), longitude: String(body.longitude), timezone: body.timezone,
        forecast_days: '2', hourly: 'wave_height',
      })
      const [weatherResponse, marineResponse] = await Promise.all([
        fetch(`https://api.open-meteo.com/v1/forecast?${weatherParams}`, {
          cache: 'no-store', signal: AbortSignal.timeout(15_000),
        }),
        fetch(`https://marine-api.open-meteo.com/v1/marine?${marineParams}`, {
          cache: 'no-store', signal: AbortSignal.timeout(15_000),
        }).catch(() => null),
      ])
      if (!weatherResponse.ok) return errorResponse('Live weather guidance is temporarily unavailable. Try again shortly.', 502)
      const weather = await weatherResponse.json() as { hourly?: { time?: string[] }; daily?: { time?: string[] } }
      if (!weather.hourly?.time?.length || !weather.daily?.time?.length) {
        return errorResponse('The forecast provider returned incomplete weather data.', 502)
      }
      const marine = marineResponse?.ok ? await marineResponse.json() : null
      return NextResponse.json({ weather, marine }, { headers: responseHeaders })
    }

    return errorResponse('Choose a supported weather action.', 400)
  } catch {
    return errorResponse('Weather services are temporarily unavailable. Please try again.', 502)
  }
}
