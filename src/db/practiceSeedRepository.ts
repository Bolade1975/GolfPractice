import type { GolfPracticeDB } from './schema'
import { planSeeding } from '../domain/practiceSeeding'
import { DEFAULT_CLUBS, DEFAULT_DRILLS } from '../domain/practiceSeedData'

function nowIso(): string {
  return new Date().toISOString()
}

/** existingKeys is built from ALL rows with a defaultKey, regardless of
 * isArchived, so an archived default is never re-inserted. */
export async function ensureDefaultClubsSeeded(db: GolfPracticeDB): Promise<void> {
  const existing = await db.clubs.toArray()
  const existingKeys = new Set(
    existing.map((c) => c.defaultKey).filter((k): k is string => k !== undefined),
  )
  const toInsert = planSeeding(existingKeys, DEFAULT_CLUBS)
  if (toInsert.length === 0) return
  const now = nowIso()
  await db.clubs.bulkAdd(toInsert.map((c) => ({ ...c, createdAt: now, updatedAt: now })))
}

export async function ensureDefaultDrillsSeeded(db: GolfPracticeDB): Promise<void> {
  const existing = await db.drills.toArray()
  const existingKeys = new Set(
    existing.map((d) => d.defaultKey).filter((k): k is string => k !== undefined),
  )
  const toInsert = planSeeding(existingKeys, DEFAULT_DRILLS)
  if (toInsert.length === 0) return
  const now = nowIso()
  await db.drills.bulkAdd(toInsert.map((d) => ({ ...d, createdAt: now, updatedAt: now })))
}
