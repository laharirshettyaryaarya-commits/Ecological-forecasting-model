import { NextRequest, NextResponse } from 'next/server'
import { fetchPlanetPositions, meanLunarNodes } from '@/lib/kala/ephemeris'

export const runtime = 'nodejs'
export const maxDuration = 30

export async function GET(request: NextRequest) {
  const date = request.nextUrl.searchParams.get('date') ?? new Date().toISOString().slice(0, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return NextResponse.json({ error: 'Use a YYYY-MM-DD date.' }, { status: 400 })
  const parsedDate = new Date(`${date}T00:00:00Z`)
  if (!Number.isFinite(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== date) return NextResponse.json({ error: 'Choose a valid calendar date.' }, { status: 400 })
  if (Math.abs(Date.now() - parsedDate.getTime()) > 365 * 24 * 60 * 60 * 1000 * 120) return NextResponse.json({ error: 'NASA Horizons date range is limited to 120 years from today.' }, { status: 400 })
  try {
    const planets = await fetchPlanetPositions(date)
    const sun = planets.find((planet) => planet.name === 'Sun')
    const moon = planets.find((planet) => planet.name === 'Moon')
    const elongationDeg = sun && moon ? Math.abs(((moon.longitudeDeg - sun.longitudeDeg + 540) % 360) - 180) : null
    const illuminationPct = elongationDeg === null ? null : (1 - Math.cos(elongationDeg * Math.PI / 180)) * 50
    const lunarPhase = elongationDeg === null || illuminationPct === null ? null : {
      elongationDeg,
      illuminationPct,
      phase: elongationDeg < 22.5 ? 'New moon' : elongationDeg < 67.5 ? 'Waxing crescent' : elongationDeg < 112.5 ? 'First quarter' : elongationDeg < 157.5 ? 'Waxing gibbous' : elongationDeg < 202.5 ? 'Full moon' : elongationDeg < 247.5 ? 'Waning gibbous' : elongationDeg < 292.5 ? 'Last quarter' : 'Waning crescent',
    }
    return NextResponse.json({
      date,
      reference: 'Geocentric geometric vectors in the J2000 ecliptic plane; longitude is measured from the J2000 vernal equinox.',
      source: 'NASA JPL Horizons API',
      planets,
      lunarNodes: meanLunarNodes(date),
      lunarPhase,
    }, { headers: { 'Cache-Control': 'public, s-maxage=21600, stale-while-revalidate=86400' } })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'NASA Horizons could not be reached.' }, { status: 502 })
  }
}
