import { NextRequest, NextResponse } from 'next/server'
import { listDatasets, MAX_CSV_BYTES, saveDataset } from '@/lib/kala/data-store'
import { INDIAN_REGIONS, isCoastalStation } from '@/lib/kala/regions'

export const runtime = 'nodejs'
export const maxDuration = 30

function sameOrigin(request: NextRequest) {
  const origin = request.headers.get('origin')
  return !origin || new URL(origin).host === request.nextUrl.host
}

export async function GET() {
  try {
    return NextResponse.json({ datasets: await listDatasets() }, {
      headers: { 'Cache-Control': 'no-store, max-age=0' },
    })
  } catch {
    return NextResponse.json({ error: 'Dataset registry is temporarily unavailable.' }, {
      status: 503,
      headers: { 'Cache-Control': 'no-store, max-age=0' },
    })
  }
}

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return NextResponse.json({ error: 'Cross-origin uploads are not allowed.' }, { status: 403 })
  const declaredSize = Number(request.headers.get('content-length') ?? 0)
  if (declaredSize > MAX_CSV_BYTES + 64_000) return NextResponse.json({ error: 'CSV files must be 10 MB or smaller.' }, { status: 413 })

  try {
    const form = await request.formData()
    const file = form.get('file')
    const category = String(form.get('category') ?? '')
    const stateCode = String(form.get('stateCode') ?? '')
    const regionName = String(form.get('regionName') ?? '').trim()
    if (!(file instanceof File)) return NextResponse.json({ error: 'Choose a CSV file to upload.' }, { status: 400 })
    if (!file.name.toLowerCase().endsWith('.csv') || file.size === 0 || file.size > MAX_CSV_BYTES) return NextResponse.json({ error: 'Upload a non-empty CSV file up to 10 MB.' }, { status: 400 })
    if (!INDIAN_REGIONS.some((region) => region.code === stateCode) || !regionName || regionName.length > 100) return NextResponse.json({ error: 'Choose a listed Indian state or union territory and station.' }, { status: 400 })
    if (category === 'tides' && !isCoastalStation(stateCode, regionName)) return NextResponse.json({ error: 'Tide-gauge datasets require a listed coastal station. Weather datasets can be added across India.' }, { status: 400 })
    const dataset = await saveDataset({ name: file.name, category, stateCode, regionName, csv: await file.text() })
    return NextResponse.json({ dataset }, { status: 201 })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Upload failed.'
    const clientError = /CSV|date|category|column|observation|quoted|row/i.test(message)
    return NextResponse.json({ error: clientError ? message : 'The dataset could not be stored. Check the Blob and Neon connections.' }, { status: clientError ? 400 : 503 })
  }
}
