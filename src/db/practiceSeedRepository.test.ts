import { beforeEach, describe, expect, it } from 'vitest'
import { GolfPracticeDB } from './schema'
import { ensureDefaultClubsSeeded, ensureDefaultDrillsSeeded } from './practiceSeedRepository'
import { DEFAULT_CLUBS, DEFAULT_DRILLS } from '../domain/practiceSeedData'

describe('practiceSeedRepository', () => {
  let db: GolfPracticeDB

  beforeEach(() => {
    db = new GolfPracticeDB(`test-seed-${Math.random()}`)
  })

  it('seeds an empty DB with all defaults', async () => {
    await ensureDefaultClubsSeeded(db)
    await ensureDefaultDrillsSeeded(db)
    expect(await db.clubs.count()).toBe(DEFAULT_CLUBS.length)
    expect(await db.drills.count()).toBe(DEFAULT_DRILLS.length)
  })

  it('re-running seeding on an already-seeded DB inserts nothing', async () => {
    await ensureDefaultClubsSeeded(db)
    await ensureDefaultDrillsSeeded(db)
    await ensureDefaultClubsSeeded(db)
    await ensureDefaultDrillsSeeded(db)
    expect(await db.clubs.count()).toBe(DEFAULT_CLUBS.length)
    expect(await db.drills.count()).toBe(DEFAULT_DRILLS.length)
  })

  it('archiving a default drill then re-seeding does not resurrect it', async () => {
    await ensureDefaultDrillsSeeded(db)
    const first = await db.drills.toCollection().first()
    await db.drills.update(first!.id, { isArchived: true })
    await ensureDefaultDrillsSeeded(db)
    const reread = await db.drills.get(first!.id)
    expect(reread!.isArchived).toBe(true)
    expect(await db.drills.count()).toBe(DEFAULT_DRILLS.length)
  })

  it('editing a default drill field then re-seeding does not revert the edit', async () => {
    await ensureDefaultDrillsSeeded(db)
    const first = await db.drills.toCollection().first()
    await db.drills.update(first!.id, { name: 'My Custom Name' })
    await ensureDefaultDrillsSeeded(db)
    const reread = await db.drills.get(first!.id)
    expect(reread!.name).toBe('My Custom Name')
  })

  it('archiving a default club then re-seeding does not resurrect it (Addendum A4)', async () => {
    await ensureDefaultClubsSeeded(db)
    const putter = await db.clubs.get('putter')
    expect(putter).toBeDefined()
    await db.clubs.update('putter', { isArchived: true })
    await ensureDefaultClubsSeeded(db)
    const reread = await db.clubs.get('putter')
    expect(reread!.isArchived).toBe(true)
    expect(await db.clubs.count()).toBe(DEFAULT_CLUBS.length)
  })
})
