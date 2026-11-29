import { pgTable, integer, jsonb, text, timestamp, uuid, date } from 'drizzle-orm/pg-core'

export const kalaDatasets = pgTable('kala_datasets', {
  id: uuid('id').primaryKey(),
  workspaceId: text('workspace_id').notNull(),
  userId: text('user_id').notNull(),
  name: text('name').notNull(),
  category: text('category').notNull(),
  stateCode: text('state_code').notNull(),
  regionName: text('region_name').notNull(),
  blobPathname: text('blob_pathname').notNull(),
  sizeBytes: integer('size_bytes').notNull(),
  rowCount: integer('row_count').notNull(),
  columns: jsonb('columns').$type<string[]>().notNull().default([]),
  dateStart: date('date_start'),
  dateEnd: date('date_end'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const kalaModelRuns = pgTable('kala_model_runs', {
  id: uuid('id').primaryKey(),
  workspaceId: text('workspace_id').notNull(),
  userId: text('user_id').notNull(),
  stateCode: text('state_code').notNull(),
  regionName: text('region_name').notNull(),
  targetColumn: text('target_column').notNull(),
  datasetIds: jsonb('dataset_ids').$type<string[]>().notNull(),
  metrics: jsonb('metrics').$type<Record<string, number | string>>().notNull(),
  ablation: jsonb('ablation').$type<Record<string, number | string | boolean>>().notNull(),
  forecast: jsonb('forecast').$type<Array<{ date: string; value: number; lower: number; upper: number }>>().notNull(),
  modelConfig: jsonb('model_config').$type<Record<string, unknown>>().notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})
