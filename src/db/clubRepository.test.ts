import { beforeEach, describe, expect, it } from 'vitest'
import { GolfPracticeDB } from './schema'
import { ensureDefaultClubsSeeded, ensureDefaultDrillsSeeded } from './practiceSeedRepository'
import {
  ClubInUseError,
  archiveClub,
  createCustomClub,
  deleteClub,
  findDrillsReferencingClub,
  listBagClubs,
  listClubs,
  reorderClubs,
  updateClub,
} from './clubRepository'

describe('clubRepository', () => {
  let db: GolfPracticeDB

  beforeEach(async () => {
    db = new GolfPracticeDB(`test-club-${Math.random()}`)
    await ensureDefaultClubsSeeded(db)
    await ensureDefaultDrillsSeeded(db)
  })

  it('lists clubs in order', async () => {
    const clubs = await listClubs(db)
    expect(clubs[0]!.name).toBe('Driver')
    expect(clubs[clubs.length - 1]!.name).toBe('Putter')
  })

  it('listBagClubs excludes archived and out-of-bag clubs', async () => {
    await updateClub(db, 'driver', { inBag: false })
    const bag = await listBagClubs(db)
    expect(bag.find((c) => c.id === 'driver')).toBeUndefined()
  })

  it('creates a custom club with a generated id', async () => {
    const club = await createCustomClub(db, { name: 'Belly putter' })
    expect(club.id).toBeTruthy()
    expect(club.isDefault).toBe(false)
  })

  it('findDrillsReferencingClub lists referencing active drills', async () => {
    const referencing = await findDrillsReferencingClub(db, 'putter')
    expect(referencing.length).toBeGreaterThan(0)
    expect(referencing.every((d) => d.clubIds.includes('putter'))).toBe(true)
  })

  it('archiving a club does not alter drills referencing it', async () => {
    const before = await findDrillsReferencingClub(db, 'putter')
    await archiveClub(db, 'putter')
    const after = await db.drills.toArray()
    const stillReferencing = after.filter((d) => d.clubIds.includes('putter'))
    expect(stillReferencing.length).toBe(before.length)
  })

  it('renaming a club leaves old session snapshots club names unchanged', async () => {
    const now = new Date().toISOString()
    await db.practiceSessions.add({
      id: 'sess-1',
      drillId: 'putting-start-line-gate',
      snapshot: {
        drillId: 'putting-start-line-gate',
        drillName: 'Start-Line Gate',
        category: 'putting',
        description: '',
        clubs: [{ id: 'putter', name: 'Putter' }],
        tags: [],
        entryMode: 'generic',
        usesWorkingNotes: false,
        primaryMetric: {
          id: 'primary',
          label: 'x',
          unit: 'putts',
          decimals: 0,
          direction: 'higherIsBetter',
          required: true,
        },
        secondaryMetrics: [],
        scoringFingerprint: 'fp',
      },
      date: '2026-01-01',
      time: '10:00',
      clubs: [{ id: 'putter', name: 'Putter' }],
      primaryResult: 15,
      secondaryResults: [],
      comparisonKey: 'k',
      isVariation: false,
      excludedFromStats: false,
      createdAt: now,
      updatedAt: now,
    })
    await updateClub(db, 'putter', { name: 'New Putter Name' })
    const session = await db.practiceSessions.get('sess-1')
    expect(session!.snapshot.clubs[0]!.name).toBe('Putter')
    expect(session!.clubs[0]!.name).toBe('Putter')
  })

  it('deleteClub throws for a default club', async () => {
    await expect(deleteClub(db, 'putter')).rejects.toThrow()
  })

  it('deleteClub throws ClubInUseError for a referenced custom club', async () => {
    const club = await createCustomClub(db, { name: 'Custom Wedge' })
    await db.drills.update('putting-start-line-gate', { clubIds: ['putter', club.id] })
    await expect(deleteClub(db, club.id)).rejects.toBeInstanceOf(ClubInUseError)
  })

  it('deleteClub succeeds for an unreferenced custom club', async () => {
    const club = await createCustomClub(db, { name: 'Unused club' })
    await deleteClub(db, club.id)
    expect(await db.clubs.get(club.id)).toBeUndefined()
  })

  it('reorderClubs applies the given order', async () => {
    const clubs = await listClubs(db)
    const reversedIds = clubs.map((c) => c.id).reverse()
    await reorderClubs(db, reversedIds)
    const reread = await listClubs(db)
    expect(reread.map((c) => c.id)).toEqual(reversedIds)
  })
})
