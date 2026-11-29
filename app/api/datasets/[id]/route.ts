import { del } from '@vercel/blob'
import { and, eq } from 'drizzle-orm'
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { kalaDatasets } from '@/lib/db/schema'
import { SHARED_USER_ID, SHARED_WORKSPACE_ID } from '@/lib/kala/regions'
import { findDataset } from '@/lib/kala/data-store'

export const runtime = 'nodejs'

export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const origin = request.headers.get('origin')
  if (origin && new URL(origin).host !== request.nextUrl.host) return NextResponse.json({ error: 'Cross-origin requests are not allowed.' }, { status: 403 })
  try {
    const { id } = await context.params
    const dataset = await findDataset(id)
    if (!dataset) return NextResponse.json({ error: 'Dataset not found.' }, { status: 404 })
    const [deleted] = await db.delete(kalaDatasets).where(and(
      eq(kalaDatasets.id, id),
      eq(kalaDatasets.workspaceId, SHARED_WORKSPACE_ID),
      eq(kalaDatasets.userId, SHARED_USER_ID),
    )).returning({ id: kalaDatasets.id })
    if (!deleted) return NextResponse.json({ error: 'Dataset not found.' }, { status: 404 })
    await del(dataset.blobPathname).catch(() => undefined)
    return NextResponse.json({ deleted: true }, { headers: { 'Cache-Control': 'no-store, max-age=0' } })
  } catch {
    return NextResponse.json({ error: 'Dataset could not be deleted.' }, { status: 503 })
  }
}
