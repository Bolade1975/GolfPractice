import type { GolfPracticeDB } from './schema'
import { getPreferences } from './preferencesRepository'
import { EXPORT_FORMAT_VERSION, type GolfPracticeExport } from '../domain/exportFormat'
import type { ResolveImportResult } from '../domain/importPlan'

export async function exportAllData(db: GolfPracticeDB): Promise<GolfPracticeExport> {
  const [clubs, drills, practiceSessions, preferences, notes] = await Promise.all([
    db.clubs.toArray(),
    db.drills.toArray(),
    db.practiceSessions.toArray(),
    getPreferences(db),
    db.notes.toArray(),
  ])
  return {
    formatVersion: EXPORT_FORMAT_VERSION,
    exportedAt: new Date().toISOString(),
    clubs,
    drills,
    practiceSessions,
    preferences,
    notes,
  }
}

/** Writes only the resolved write sets from resolveImportWrites, inside a
 * single transaction — throwing anywhere aborts the whole transaction and
 * Dexie rolls back automatically, so a forced failure leaves the DB
 * completely unchanged. */
export async function importData(
  db: GolfPracticeDB,
  plan: Extract<ResolveImportResult, { ok: true }>,
): Promise<{ imported: Record<string, number> }> {
  const { writes } = plan
  return db.transaction(
    'rw',
    db.clubs,
    db.drills,
    db.practiceSessions,
    db.preferences,
    db.notes,
    async () => {
      if (writes.clubsToWrite.length > 0) await db.clubs.bulkPut(writes.clubsToWrite)
      if (writes.drillsToWrite.length > 0) await db.drills.bulkPut(writes.drillsToWrite)
      if (writes.sessionsToWrite.length > 0)
        await db.practiceSessions.bulkPut(writes.sessionsToWrite)
      if (writes.notesToWrite.length > 0) await db.notes.bulkPut(writes.notesToWrite)
      if (writes.preferencesToWrite) await db.preferences.put(writes.preferencesToWrite)
      return {
        imported: {
          clubs: writes.clubsToWrite.length,
          drills: writes.drillsToWrite.length,
          practiceSessions: writes.sessionsToWrite.length,
          notes: writes.notesToWrite.length,
          preferences: writes.preferencesToWrite ? 1 : 0,
        },
      }
    },
  )
}
