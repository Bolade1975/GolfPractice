import Dexie, { type Table } from 'dexie'
import { afterEach, describe, expect, it } from 'vitest'
import { GolfPracticeDB } from './schema'
import type { Club, DrillDefinition, PracticeSession, Preferences } from '../domain/types'

// A minimal standalone Dexie subclass that only ever registers .version(1) —
// deliberately NOT importing the real GolfPracticeDB — so opening it and
// populating it simulates exactly what a real user's browser already has on
// disk before this release ships. Copied verbatim from the v1 .stores()
// block in schema.ts; must never be changed to track schema.ts's v2 block.
class LegacyV1DB extends Dexie {
  clubs!: Table<Club, string>
  drills!: Table<DrillDefinition, string>
  practiceSessions!: Table<PracticeSession, string>
  preferences!: Table<Preferences, string>

  constructor(name: string) {
    super(name)
    this.version(1).stores({
      clubs: 'id, order, defaultKey, isArchived',
      drills: 'id, category, defaultKey, isArchived, isCustom',
      practiceSessions: 'id, drillId, variantId, date, excludedFromStats',
      preferences: 'id',
    })
  }
}

const now = '2026-01-01T00:00:00.000Z'

function seedClub(overrides: Partial<Club> = {}): Club {
  return {
    id: 'putter',
    name: 'Putter',
    order: 0,
    inBag: true,
    isDefault: true,
    defaultKey: 'putter',
    isArchived: false,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  }
}

function seedDrill(overrides: Partial<DrillDefinition> = {}): DrillDefinition {
  return {
    id: 'drill-1',
    name: 'Start-Line Gate',
    category: 'putting',
    description: 'Roll putts through a gate.',
    clubIds: ['putter'],
    tags: ['Technique'],
    isFavorite: false,
    isArchived: false,
    isCustom: false,
    defaultKey: 'putting-start-line-gate',
    entryMode: 'generic',
    usesWorkingNotes: false,
    variants: [],
    defaultBalls: 10,
    primaryMetric: {
      id: 'primary',
      label: 'Made',
      unit: 'putts',
      decimals: 0,
      direction: 'higherIsBetter',
      required: true,
    },
    secondaryMetrics: [],
    createdAt: now,
    updatedAt: now,
    ...overrides,
  }
}

function seedSession(overrides: Partial<PracticeSession> = {}): PracticeSession {
  return {
    id: 'session-1',
    drillId: 'drill-1',
    snapshot: {
      drillId: 'drill-1',
      drillName: 'Start-Line Gate',
      category: 'putting',
      description: 'Roll putts through a gate.',
      clubs: [{ id: 'putter', name: 'Putter' }],
      tags: ['Technique'],
      entryMode: 'generic',
      usesWorkingNotes: false,
      balls: 10,
      primaryMetric: {
        id: 'primary',
        label: 'Made',
        unit: 'putts',
        decimals: 0,
        direction: 'higherIsBetter',
        required: true,
      },
      secondaryMetrics: [],
      scoringFingerprint: 'fp-1',
    },
    date: '2026-01-05',
    time: '09:30',
    clubs: [{ id: 'putter', name: 'Putter' }],
    ballsUsed: 10,
    primaryResult: 7,
    secondaryResults: [],
    comparisonKey: 'ck-1',
    isVariation: false,
    excludedFromStats: false,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  }
}

function seedPreferences(overrides: Partial<Preferences> = {}): Preferences {
  return {
    id: 'singleton',
    defaultDistanceUnit: 'metres',
    defaultProximityUnit: 'feet',
    createdAt: now,
    updatedAt: now,
    ...overrides,
  }
}

describe('schema v1 -> v2 migration', () => {
  const dbName = `migration-test-${Math.random()}`
  const openDbs: Dexie[] = []

  afterEach(() => {
    for (const d of openDbs) d.close()
    openDbs.length = 0
  })

  it('upgrades an existing v1 database non-destructively and adds an empty notes table', async () => {
    // 1-2: create a real v1-only database and populate it with
    // representative rows, exactly as a shipped app would have on disk.
    const legacyDb = new LegacyV1DB(dbName)
    openDbs.push(legacyDb)
    await legacyDb.open()

    const club = seedClub()
    const drill = seedDrill()
    const session = seedSession()
    const preferences = seedPreferences()

    await legacyDb.clubs.add(club)
    await legacyDb.drills.add(drill)
    await legacyDb.practiceSessions.add(session)
    await legacyDb.preferences.add(preferences)

    legacyDb.close()

    // 3: open a NEW instance of the real GolfPracticeDB (registers both
    // .version(1) and .version(2)) against the SAME db name — this forces
    // Dexie's real upgrade path to run, exactly as a user's browser would on
    // the next app load after this update ships.
    const upgradedDb = new GolfPracticeDB(dbName)
    openDbs.push(upgradedDb)
    await upgradedDb.open()

    // 4: every previously-inserted row is present, unchanged.
    expect(await upgradedDb.clubs.count()).toBe(1)
    expect(await upgradedDb.clubs.get('putter')).toEqual(club)

    expect(await upgradedDb.drills.count()).toBe(1)
    expect(await upgradedDb.drills.get('drill-1')).toEqual(drill)

    expect(await upgradedDb.practiceSessions.count()).toBe(1)
    const rereadSession = await upgradedDb.practiceSessions.get('session-1')
    expect(rereadSession).toEqual(session)
    // Explicitly re-check a nested snapshot field survived byte-for-byte.
    expect(rereadSession!.snapshot.scoringFingerprint).toBe('fp-1')
    expect(rereadSession!.snapshot.clubs).toEqual([{ id: 'putter', name: 'Putter' }])

    expect(await upgradedDb.preferences.count()).toBe(1)
    expect(await upgradedDb.preferences.get('singleton')).toEqual(preferences)

    // notes table exists and is empty.
    expect(await upgradedDb.notes.count()).toBe(0)
    expect(await upgradedDb.notes.toArray()).toEqual([])

    upgradedDb.close()

    // 5 (idempotency): opening the same upgraded db a second time does not
    // duplicate or alter anything.
    const reopenedDb = new GolfPracticeDB(dbName)
    openDbs.push(reopenedDb)
    await reopenedDb.open()

    expect(await reopenedDb.clubs.count()).toBe(1)
    expect(await reopenedDb.drills.count()).toBe(1)
    expect(await reopenedDb.practiceSessions.count()).toBe(1)
    expect(await reopenedDb.preferences.count()).toBe(1)
    expect(await reopenedDb.notes.count()).toBe(0)

    expect(await reopenedDb.clubs.get('putter')).toEqual(club)
    expect(await reopenedDb.practiceSessions.get('session-1')).toEqual(session)
  })
})
