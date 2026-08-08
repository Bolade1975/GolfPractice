import { beforeEach, describe, expect, it } from 'vitest'
import { GolfPracticeDB } from './schema'
import { ensureDefaultClubsSeeded, ensureDefaultDrillsSeeded } from './practiceSeedRepository'
import {
  DrillInUseError,
  createCustomDrill,
  deleteDrillDefinition,
  duplicateDrill,
  getDrill,
  listDrills,
  setDrillArchived,
  setDrillFavorite,
  updateDrill,
} from './drillRepository'
import { completeSession, startSessionDraft } from './practiceSessionRepository'

describe('drillRepository', () => {
  let db: GolfPracticeDB

  beforeEach(async () => {
    db = new GolfPracticeDB(`test-drill-${Math.random()}`)
    await ensureDefaultClubsSeeded(db)
    await ensureDefaultDrillsSeeded(db)
  })

  it('lists drills filtered by category', async () => {
    const puttingDrills = await listDrills(db, { category: 'putting' })
    expect(puttingDrills).toHaveLength(10)
    expect(puttingDrills.every((d) => d.category === 'putting')).toBe(true)
  })

  it('excludes archived drills by default', async () => {
    await setDrillArchived(db, 'putting-start-line-gate', true)
    const active = await listDrills(db)
    expect(active.find((d) => d.id === 'putting-start-line-gate')).toBeUndefined()
    const all = await listDrills(db, { includeArchived: true })
    expect(all.find((d) => d.id === 'putting-start-line-gate')).toBeDefined()
  })

  it('createCustomDrill sets isCustom true and no defaultKey', async () => {
    const drill = await createCustomDrill(db, {
      name: 'My Drill',
      category: 'other',
      description: 'desc',
      clubIds: [],
      tags: [],
      isFavorite: false,
      entryMode: 'generic',
      usesWorkingNotes: false,
      variants: [],
      primaryMetric: {
        id: 'primary',
        label: 'x',
        unit: 'points',
        decimals: 0,
        direction: 'higherIsBetter',
        required: true,
      },
      secondaryMetrics: [],
    })
    expect(drill.isCustom).toBe(true)
    expect(drill.defaultKey).toBeUndefined()
  })

  it('duplicateDrill retains entryMode, usesWorkingNotes, and variants unchanged', async () => {
    const source = await getDrill(db, 'putting-5-7-9-11-13-15m-distance-control')
    const copy = await duplicateDrill(db, source!.id)
    expect(copy.entryMode).toBe(source!.entryMode)
    expect(copy.usesWorkingNotes).toBe(source!.usesWorkingNotes)
    expect(copy.variants).toEqual(source!.variants)
    expect(copy.isCustom).toBe(true)
    expect(copy.defaultKey).toBeUndefined()
    expect(copy.name).toBe(`${source!.name} (copy)`)
  })

  it('duplicating a fixedPuttingGrid drill retains entryMode regardless of isCustom', async () => {
    const source = await getDrill(db, 'putting-5-10-15-20ft-challenge')
    const copy = await duplicateDrill(db, source!.id)
    expect(copy.entryMode).toBe('fixedPuttingGrid')
  })

  it('updateDrill rejects mutation of id/defaultKey/isCustom by ignoring those keys and reverts entryMode to generic when the fixed grid distribution is broken', async () => {
    const updated = await updateDrill(db, 'putting-5-10-15-20ft-challenge', { defaultBalls: 20 })
    expect(updated.entryMode).toBe('generic')
  })

  it('updateDrill keeps fixedPuttingGrid entry mode when the distribution is untouched', async () => {
    const updated = await updateDrill(db, 'putting-5-10-15-20ft-challenge', { name: 'Renamed' })
    expect(updated.entryMode).toBe('fixedPuttingGrid')
  })

  it('deleteDrillDefinition throws for a default (non-custom) drill', async () => {
    await expect(deleteDrillDefinition(db, 'putting-start-line-gate')).rejects.toThrow()
  })

  it('deleteDrillDefinition throws DrillInUseError for a custom drill with sessions', async () => {
    const custom = await createCustomDrill(db, {
      name: 'Custom',
      category: 'other',
      description: '',
      clubIds: [],
      tags: [],
      isFavorite: false,
      entryMode: 'generic',
      usesWorkingNotes: false,
      variants: [],
      primaryMetric: {
        id: 'primary',
        label: 'x',
        unit: 'points',
        decimals: 0,
        direction: 'higherIsBetter',
        required: true,
      },
      secondaryMetrics: [],
    })
    const draft = await startSessionDraft(db, { drillId: custom.id })
    await completeSession(db, { ...draft, primaryResult: 5, secondaryResults: [] })
    await expect(deleteDrillDefinition(db, custom.id)).rejects.toBeInstanceOf(DrillInUseError)
  })

  it('setDrillFavorite toggles favorite flag', async () => {
    const updated = await setDrillFavorite(db, 'putting-start-line-gate', true)
    expect(updated.isFavorite).toBe(true)
  })

  it('editing a live drill after a session exists does not change that sessions rendered snapshot', async () => {
    const draft = await startSessionDraft(db, { drillId: 'putting-start-line-gate' })
    const session = await completeSession(db, { ...draft, primaryResult: 18, secondaryResults: [] })
    const before = JSON.stringify(session.snapshot)

    await updateDrill(db, 'putting-start-line-gate', {
      name: 'Edited Name',
      primaryMetric: { ...draft.snapshot.primaryMetric, goal: 5 },
    })

    const reread = await db.practiceSessions.get(session.id)
    expect(JSON.stringify(reread!.snapshot)).toBe(before)
  })
})
