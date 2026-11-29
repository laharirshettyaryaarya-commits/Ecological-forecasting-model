import { del, put } from '@vercel/blob'
import { randomUUID } from 'node:crypto'
import { and, desc, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { kalaDatasets } from '@/lib/db/schema'
import { canonicalHeader, parseCsv, parseObservationDate } from '@/lib/kala/csv'
import { SHARED_USER_ID, SHARED_WORKSPACE_ID } from '@/lib/kala/regions'

export const MAX_CSV_BYTES = 10 * 1024 * 1024
export const DATASET_CATEGORIES = ['weather', 'tides', 'crops', 'ephemeris', 'other'] as const

export async function saveDataset(input: {
  name: string
  category: string
  stateCode: string
  regionName: string
  csv: string
  replaceExisting?: boolean
}) {
  if (!DATASET_CATEGORIES.includes(input.category as (typeof DATASET_CATEGORIES)[number])) throw new Error('Choose a valid dataset category.')
  if (input.csv.length > MAX_CSV_BYTES) throw new Error('CSV files must be 10 MB or smaller.')
  const parsed = parseCsv(input.csv)
  const dateIndex = parsed.headers.findIndex((header) => canonicalHeader(header) === 'date')
  if (dateIndex < 0) throw new Error('Add a date or timestamp column so observations can be ordered in time.')
  const dates = parsed.rows.map((row) => parseObservationDate(row[dateIndex] ?? '')).filter((date): date is string => Boolean(date)).sort()
  if (dates.length < 1) throw new Error('No valid dates were found in this CSV.')
  if (dates.length < parsed.rows.length * 0.5) throw new Error('At least half of the observation rows need a readable date.')
  const fileName = input.name.replace(/[^a-zA-Z0-9._-]+/g, '-').slice(0, 120) || `${input.category}.csv`
  const [existing] = input.replaceExisting
    ? await db.select({ id: kalaDatasets.id, blobPathname: kalaDatasets.blobPathname }).from(kalaDatasets)
      .where(and(
        eq(kalaDatasets.workspaceId, SHARED_WORKSPACE_ID),
        eq(kalaDatasets.userId, SHARED_USER_ID),
        eq(kalaDatasets.name, fileName),
        eq(kalaDatasets.category, input.category),
        eq(kalaDatasets.stateCode, input.stateCode),
        eq(kalaDatasets.regionName, input.regionName),
      )).orderBy(desc(kalaDatasets.createdAt)).limit(1)
    : []
  const id = existing?.id ?? randomUUID()
  const blob = await put(`kala-chakra/${id}/${fileName}`, new Blob([input.csv], { type: 'text/csv;charset=utf-8' }), {
    access: 'private', addRandomSuffix: true, contentType: 'text/csv',
  })
  const values = {
    workspaceId: SHARED_WORKSPACE_ID,
    userId: SHARED_USER_ID,
    name: fileName,
    category: input.category,
    stateCode: input.stateCode,
    regionName: input.regionName,
    blobPathname: blob.pathname,
    sizeBytes: Buffer.byteLength(input.csv, 'utf8'),
    rowCount: parsed.rows.length,
    columns: parsed.headers.map(canonicalHeader),
    dateStart: dates[0],
    dateEnd: dates[dates.length - 1],
  }

  let record
  try {
    const returned = existing
      ? await db.update(kalaDatasets).set({ ...values, createdAt: new Date() })
        .where(and(
          eq(kalaDatasets.id, existing.id),
          eq(kalaDatasets.workspaceId, SHARED_WORKSPACE_ID),
          eq(kalaDatasets.userId, SHARED_USER_ID),
        )).returning({
          id: kalaDatasets.id,
          name: kalaDatasets.name,
          category: kalaDatasets.category,
          stateCode: kalaDatasets.stateCode,
          regionName: kalaDatasets.regionName,
          sizeBytes: kalaDatasets.sizeBytes,
          rowCount: kalaDatasets.rowCount,
          columns: kalaDatasets.columns,
          dateStart: kalaDatasets.dateStart,
          dateEnd: kalaDatasets.dateEnd,
          createdAt: kalaDatasets.createdAt,
        })
      : await db.insert(kalaDatasets).values({ id, ...values }).returning({
          id: kalaDatasets.id,
          name: kalaDatasets.name,
          category: kalaDatasets.category,
          stateCode: kalaDatasets.stateCode,
          regionName: kalaDatasets.regionName,
          sizeBytes: kalaDatasets.sizeBytes,
          rowCount: kalaDatasets.rowCount,
          columns: kalaDatasets.columns,
          dateStart: kalaDatasets.dateStart,
          dateEnd: kalaDatasets.dateEnd,
          createdAt: kalaDatasets.createdAt,
        })
    record = returned[0]
    if (!record) throw new Error('The dataset could not be saved.')
  } catch (error) {
    await del(blob.pathname)
    throw error
  }

  if (existing?.blobPathname) await del(existing.blobPathname).catch(() => undefined)
  return record
}

export async function listDatasets() {
  return db.select({
    id: kalaDatasets.id,
    name: kalaDatasets.name,
    category: kalaDatasets.category,
    stateCode: kalaDatasets.stateCode,
    regionName: kalaDatasets.regionName,
    sizeBytes: kalaDatasets.sizeBytes,
    rowCount: kalaDatasets.rowCount,
    columns: kalaDatasets.columns,
    dateStart: kalaDatasets.dateStart,
    dateEnd: kalaDatasets.dateEnd,
    createdAt: kalaDatasets.createdAt,
  }).from(kalaDatasets)
    .where(and(eq(kalaDatasets.workspaceId, SHARED_WORKSPACE_ID), eq(kalaDatasets.userId, SHARED_USER_ID)))
    .orderBy(desc(kalaDatasets.createdAt))
}

export async function findDataset(id: string) {
  const [dataset] = await db.select().from(kalaDatasets).where(and(eq(kalaDatasets.id, id), eq(kalaDatasets.workspaceId, SHARED_WORKSPACE_ID), eq(kalaDatasets.userId, SHARED_USER_ID))).limit(1)
  return dataset
}
