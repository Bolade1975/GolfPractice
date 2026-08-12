import { beforeEach, describe, expect, it } from 'vitest'
import { GolfPracticeDB } from './schema'
import { ensureDefaultClubsSeeded, ensureDefaultDrillsSeeded } from './practiceSeedRepository'
import { exportAllData, importData } from './exportRepository'
import { validateExportFile } from '../domain/importValidation'
import { buildImportPreview, resolveImportWrites, type ExistingData } from '../domain/importPlan'
import { getPreferences } from './preferencesRepository'
import { startSessionDraft, completeSession } from './practiceSessionRepository'
import { createCustomClub } from './clubRepository'
import { createNote } from './notesRepository'

async function existingDataFrom(db: GolfPracticeDB): Promise<ExistingData> {
  return {
    clubs: await db.clubs.toArray(),
    drills: await db.drills.toArray(),
    sessions: await db.practiceSessions.toArray(),
    preferences: await getPreferences(db),
    notes: await db.notes.toArray(),
  }
}

describe('exportRepository', () => {
  let db: GolfPracticeDB

  beforeEach(async () => {
    db = new GolfPracticeDB(`test-export-${Math.random()}`)
    await ensureDefaultClubsSeeded(db)
    await ensureDefaultDrillsSeeded(db)
  })

  it('exportAllData produces a validatable export', async () => {
    const data = await exportAllData(db)
    const result = validateExportFile(data)
    expect(result.valid).toBe(true)
  })

  it('re-importing the exact same export into the same DB creates zero new rows (default-catalogue rows never duplicated)', async () => {
    const exported = await exportAllData(db)
    const existing = await existingDataFrom(db)
    const preview = buildImportPreview(existing, exported)
    expect(preview.perTable.clubs.new).toBe(0)
    expect(preview.perTable.drills.new).toBe(0)
    expect(preview.perTable.clubs.exactMatch).toBe(existing.clubs.length)
    expect(preview.perTable.drills.exactMatch).toBe(existing.drills.length)

    const plan = resolveImportWrites(existing, exported, 'skip')
    expect(plan.ok).toBe(true)
    if (!plan.ok) return
    const result = await importData(db, plan)
    expect(result.imported.clubs).toBe(0)
    expect(result.imported.drills).toBe(0)
    expect(await db.clubs.count()).toBe(existing.clubs.length)
    expect(await db.drills.count()).toBe(existing.drills.length)
  })

  it('importing into a fresh DB (with a custom club/session/note) round-trips without loss', async () => {
    const customClub = await createCustomClub(db, { name: 'Belly Putter' })
    const draft = await startSessionDraft(db, { drillId: 'putting-start-line-gate' })
    await completeSession(db, { ...draft, primaryResult: 17, secondaryResults: [] })
    await createNote(db, {
      date: '2026-01-02',
      category: 'putting',
      source: 'ownNote',
      text: 'Keep it smooth.',
    })

    const exported = await exportAllData(db)
    expect(exported.notes).toHaveLength(1)

    const freshDb = new GolfPracticeDB(`test-export-fresh-${Math.random()}`)
    const existing = await existingDataFrom(freshDb)
    const plan = resolveImportWrites(existing, exported, 'copyAsNew')
    expect(plan.ok).toBe(true)
    if (!plan.ok) return
    const result = await importData(freshDb, plan)
    expect(result.imported.clubs).toBe(exported.clubs.length)
    expect(result.imported.drills).toBe(exported.drills.length)
    expect(result.imported.practiceSessions).toBe(1)
    expect(result.imported.notes).toBe(1)

    const importedClubs = await freshDb.clubs.toArray()
    expect(importedClubs.find((c) => c.name === 'Belly Putter')).toBeDefined()
    // Reference from db.clubs.count() sanity — not strictly asserting custom club id here.
    expect(customClub.name).toBe('Belly Putter')

    const importedNotes = await freshDb.notes.toArray()
    expect(importedNotes.find((n) => n.text === 'Keep it smooth.')).toBeDefined()
  })

  it('a forced failure mid-transaction leaves the DB completely unchanged', async () => {
    const before = {
      clubs: await db.clubs.count(),
      drills: await db.drills.count(),
      sessions: await db.practiceSessions.count(),
    }

    const exported = await exportAllData(db)
    const existing = await existingDataFrom(db)
    const plan = resolveImportWrites(existing, exported, 'copyAsNew')
    expect(plan.ok).toBe(true)
    if (!plan.ok) return

    // Force a failure partway through the transaction, after some writes
    // have already been staged, and confirm Dexie rolls everything back.
    await expect(
      db.transaction('rw', db.clubs, db.drills, db.practiceSessions, db.preferences, async () => {
        await db.clubs.bulkPut(plan.writes.clubsToWrite)
        await db.drills.bulkPut(plan.writes.drillsToWrite)
        throw new Error('forced failure')
      }),
    ).rejects.toThrow('forced failure')

    const after = {
      clubs: await db.clubs.count(),
      drills: await db.drills.count(),
      sessions: await db.practiceSessions.count(),
    }
    expect(after).toEqual(before)
  })
})
