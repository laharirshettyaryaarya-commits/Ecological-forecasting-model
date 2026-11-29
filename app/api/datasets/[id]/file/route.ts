import { get } from '@vercel/blob'
import { NextRequest, NextResponse } from 'next/server'
import { findDataset } from '@/lib/kala/data-store'

export const runtime = 'nodejs'

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params
    const dataset = await findDataset(id)
    if (!dataset) return NextResponse.json({ error: 'Dataset not found.' }, { status: 404 })
    const file = await get(dataset.blobPathname, { access: 'private', ifNoneMatch: request.headers.get('if-none-match') ?? undefined })
    if (!file) return NextResponse.json({ error: 'Dataset file not found.' }, { status: 404 })
    if (file.statusCode === 304) return new NextResponse(null, { status: 304, headers: { ETag: file.blob.etag, 'Cache-Control': 'private, no-cache' } })
    return new NextResponse(file.stream, {
      headers: {
        'Content-Type': file.blob.contentType || 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${dataset.name.replace(/["\\\r\n]/g, '')}"`,
        'Cache-Control': 'private, no-cache',
        ETag: file.blob.etag,
      },
    })
  } catch {
    return NextResponse.json({ error: 'Dataset download is temporarily unavailable.' }, { status: 503 })
  }
}
