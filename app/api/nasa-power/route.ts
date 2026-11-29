import { NextRequest, NextResponse } from 'next/server'
import { saveDataset } from '@/lib/kala/data-store'
import { getState } from '@/lib/kala/regions'

export const runtime = 'nodejs'
export const maxDuration = 60

export async function POST(request: NextRequest) {
  const origin = request.headers.get('origin')
  if (origin && new URL(origin).host !== request.nextUrl.host) return NextResponse.json({ error: 'Cross-origin requests are not allowed.' }, { status: 403 })
  try {
    const { stateCode, station } = await request.json() as { stateCode?: string; station?: string }
    const state = getState(String(stateCode ?? ''))
    const node = state?.nodes.find((candidate) => candidate.name === station && candidate.kind === 'coastal')
    if (!state || !node) return NextResponse.json({ error: 'Choose a listed coastal station.' }, { status: 400 })

    const end = new Date(Date.now() - 2 * 86400000).toISOString().slice(0, 10).replaceAll('-', '')
    const params = new URLSearchParams({
      parameters: 'PRECTOTCORR,T2M,RH2M', community: 'AG', longitude: String(node.longitude), latitude: String(node.latitude),
      start: '19810101', end, format: 'JSON',
    })
    const response = await fetch(`https://power.larc.nasa.gov/api/temporal/daily/point?${params}`, { signal: AbortSignal.timeout(45_000), next: { revalidate: 86400 } })
    if (!response.ok) return NextResponse.json({ error: `NASA POWER returned ${response.status}. Try again later.` }, { status: 502 })
    const payload = await response.json() as { properties?: { parameter?: Record<string, Record<string, number>> }; messages?: string[] }
    const parameters = payload.properties?.parameter
    if (!parameters?.PRECTOTCORR || !parameters.T2M || !parameters.RH2M) return NextResponse.json({ error: 'NASA POWER returned an incomplete daily dataset.' }, { status: 502 })
    const dates = Object.keys(parameters.PRECTOTCORR).filter((date) => parameters.T2M?.[date] !== undefined && parameters.RH2M?.[date] !== undefined).sort()
    const csv = [
      'date,location,latitude,longitude,rainfall_mm,temperature_c,humidity_pct,source',
      ...dates.map((date) => `${date},${node.name},${node.latitude},${node.longitude},${parameters.PRECTOTCORR[date]},${parameters.T2M[date]},${parameters.RH2M[date]},NASA POWER`),
    ].join('\n')
    const dataset = await saveDataset({
      name: `NASA-POWER-${node.name}-daily.csv`, category: 'weather', stateCode: state.code, regionName: node.name, csv, replaceExisting: true,
    })
    return NextResponse.json({ dataset, source: 'NASA POWER Daily Point API', rowCount: dates.length })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'NASA POWER import failed.' }, { status: 502 })
  }
}
