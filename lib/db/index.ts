import { Pool } from 'pg'
import { drizzle } from 'drizzle-orm/node-postgres'
import * as schema from './schema'

const connectionString = process.env.DATABASE_URL ?? process.env.POSTGRES_URL
if (!connectionString) throw new Error('The Neon database connection is not configured.')

const globalPool = globalThis as typeof globalThis & { kalaPgPool?: Pool }
const pool = globalPool.kalaPgPool ?? new Pool({ connectionString, max: 4 })
if (process.env.NODE_ENV !== 'production') globalPool.kalaPgPool = pool

export const db = drizzle(pool, { schema })
