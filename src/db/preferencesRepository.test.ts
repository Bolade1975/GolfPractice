import { beforeEach, describe, expect, it } from 'vitest'
import { GolfPracticeDB } from './schema'
import { getPreferences, updatePreferences } from './preferencesRepository'
import { ensureDefaultDrillsSeeded, ensureDefaultClubsSeeded } from './practiceSeedRepository'
import { startSessionDraft, completeSession } from './practiceSessionRepository'

describe('preferencesRepository', () => {
  let db: GolfPracticeDB

  beforeEach(() => {
    db = new GolfPracticeDB(`test-prefs-${Math.random()}`)
  })

  it('returns default preferences shape when no row exists yet', async () => {
    const prefs = await getPreferences(db)
    expect(prefs.defaultDistanceUnit).toBe('metres')
    expect(prefs.defaultProximityUnit).toBe('metres')
  })

  it('updatePreferences persists and getPreferences reflects it', async () => {
    await updatePreferences(db, { defaultDistanceUnit: 'feet' })
    const prefs = await getPreferences(db)
    expect(prefs.defaultDistanceUnit).toBe('feet')
  })

  it('changing preferences after drills/sessions exist does not alter any existing DrillDefinition or DrillSnapshot field', async () => {
    await ensureDefaultClubsSeeded(db)
    await ensureDefaultDrillsSeeded(db)
    const draft = await startSessionDraft(db, { drillId: 'putting-start-line-gate' })
    const session = await completeSession(db, { ...draft, primaryResult: 18, secondaryResults: [] })
    const drillBefore = await db.drills.get('putting-start-line-gate')

    await updatePreferences(db, { defaultDistanceUnit: 'feet', defaultProximityUnit: 'feet' })

    const drillAfter = await db.drills.get('putting-start-line-gate')
    expect(drillAfter).toEqual(drillBefore)
    const sessionAfter = await db.practiceSessions.get(session.id)
    expect(sessionAfter!.snapshot).toEqual(session.snapshot)
  })
})
