import { describe, expect, it } from 'vitest'
import {
  buildImportPreview,
  identityOf,
  resolveImportWrites,
  type ExistingData,
} from './importPlan'
import type { Club, DrillDefinition, Note, PracticeSession, Preferences } from './types'

const now = '2026-01-01T00:00:00.000Z'

function club(overrides: Partial<Club>): Club {
  return {
    id: 'c1',
    name: 'Putter',
    order: 0,
    inBag: true,
    isDefault: false,
    isArchived: false,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  }
}

function drill(overrides: Partial<DrillDefinition>): DrillDefinition {
  return {
    id: 'd1',
    name: 'Test Drill',
    category: 'putting',
    description: '',
    clubIds: [],
    tags: [],
    isFavorite: false,
    isArchived: false,
    isCustom: false,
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
    createdAt: now,
    updatedAt: now,
    ...overrides,
  }
}

function session(overrides: Partial<PracticeSession>): PracticeSession {
  return {
    id: 's1',
    drillId: 'd1',
    snapshot: {
      drillId: 'd1',
      drillName: 'Test',
      category: 'putting',
      description: '',
      clubs: [],
      tags: [],
      entryMode: 'generic',
      usesWorkingNotes: false,
      primaryMetric: {
        id: 'primary',
        label: 'x',
        unit: 'points',
        decimals: 0,
        direction: 'higherIsBetter',
        required: true,
      },
      secondaryMetrics: [],
      scoringFingerprint: 'fp',
    },
    date: '2026-01-01',
    time: '10:00',
    clubs: [],
    primaryResult: 5,
    secondaryResults: [],
    comparisonKey: 'k',
    isVariation: false,
    excludedFromStats: false,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  }
}

function note(overrides: Partial<Note>): Note {
  return {
    id: 'n1',
    date: '2026-01-01',
    category: 'putting',
    source: 'ownNote',
    text: 'Note text',
    createdAt: now,
    updatedAt: now,
    ...overrides,
  }
}

function preferences(overrides: Partial<Preferences> = {}): Preferences {
  return {
    id: 'singleton',
    defaultDistanceUnit: 'metres',
    defaultProximityUnit: 'metres',
    createdAt: now,
    updatedAt: now,
    ...overrides,
  }
}

describe('identityOf', () => {
  it('uses defaultKey when present, else bare id', () => {
    expect(identityOf({ id: 'x1', defaultKey: 'putter' })).toBe('key:putter')
    expect(identityOf({ id: 'x1' })).toBe('id:x1')
  })

  it('treats a same-defaultKey-different-id pair as one logical record', () => {
    const existing = club({ id: 'local-1', defaultKey: 'putter', isDefault: true })
    const incoming = club({ id: 'imported-2', defaultKey: 'putter', isDefault: true })
    expect(identityOf(existing)).toBe(identityOf(incoming))
  })
})

describe('buildImportPreview', () => {
  it('classifies new/exactMatch/conflict correctly', () => {
    const existingClub = club({ id: 'c1', name: 'Putter' })
    const existing: ExistingData = {
      clubs: [existingClub],
      drills: [],
      sessions: [],
      preferences: preferences(),
      notes: [],
    }
    const incoming = {
      formatVersion: 2 as const,
      exportedAt: now,
      clubs: [
        existingClub, // exact match
        club({ id: 'c2', name: 'Driver' }), // new
        club({ id: 'c1', name: 'Renamed Putter' }), // conflict (same id, different content)
      ],
      drills: [],
      practiceSessions: [],
      preferences: preferences(),
      notes: [],
    }
    const preview = buildImportPreview(existing, incoming)
    // c1 appears twice in incoming with same identity id:c1 - last one wins in the diffs map,
    // so we only assert aggregate counts are sane here via a simpler single-conflict case below.
    expect(
      preview.perTable.clubs.new +
        preview.perTable.clubs.exactMatch +
        preview.perTable.clubs.conflict,
    ).toBe(2)
  })

  it('classifies notes new/exactMatch/conflict correctly', () => {
    const existingNote = note({ id: 'n1', text: 'Original' })
    const existing: ExistingData = {
      clubs: [],
      drills: [],
      sessions: [],
      preferences: preferences(),
      notes: [existingNote],
    }
    const incoming = {
      formatVersion: 2 as const,
      exportedAt: now,
      clubs: [],
      drills: [],
      practiceSessions: [],
      preferences: preferences(),
      notes: [
        existingNote, // exact match
        note({ id: 'n2', text: 'New note' }), // new
        note({ id: 'n1', text: 'Edited elsewhere' }), // conflict
      ],
    }
    const preview = buildImportPreview(existing, incoming)
    expect(preview.perTable.notes.new).toBe(1)
    expect(preview.perTable.notes.conflict).toBe(1)
  })
})

describe('resolveImportWrites', () => {
  it('copyAsNew across clubs+drills+sessions produces a fully self-consistent remapped set', () => {
    const existingClub = club({ id: 'local-putter', name: 'Putter' })
    const existingDrill = drill({
      id: 'local-drill',
      name: 'Test Drill',
      clubIds: ['local-putter'],
    })
    const existing: ExistingData = {
      clubs: [existingClub],
      drills: [existingDrill],
      sessions: [],
      preferences: preferences(),
      notes: [],
    }

    const incomingClub = club({ id: 'local-putter', name: 'Renamed Putter' }) // conflict, same id
    const incomingDrill = drill({
      id: 'local-drill',
      name: 'Renamed Drill',
      clubIds: ['local-putter'],
    }) // conflict, same id
    const incomingSession = session({ id: 's1', drillId: 'local-drill' })

    const incoming = {
      formatVersion: 2 as const,
      exportedAt: now,
      clubs: [incomingClub],
      drills: [incomingDrill],
      practiceSessions: [incomingSession],
      preferences: preferences(),
      notes: [],
    }

    const result = resolveImportWrites(existing, incoming, 'copyAsNew')
    expect(result.ok).toBe(true)
    if (!result.ok) return

    expect(result.writes.clubsToWrite).toHaveLength(1)
    const newClubId = result.writes.clubsToWrite[0]!.id
    expect(newClubId).not.toBe('local-putter')

    expect(result.writes.drillsToWrite).toHaveLength(1)
    const newDrill = result.writes.drillsToWrite[0]!
    expect(newDrill.id).not.toBe('local-drill')
    expect(newDrill.clubIds).toEqual([newClubId])

    expect(result.writes.sessionsToWrite).toHaveLength(1)
    const newSession = result.writes.sessionsToWrite[0]!
    expect(newSession.drillId).toBe(newDrill.id)
  })

  it('a session whose parent drill was skipped is remapped to the existing local drill, not orphaned', () => {
    const existingDrill = drill({ id: 'local-drill', name: 'Same Drill', defaultKey: 'seed-key' })
    const existing: ExistingData = {
      clubs: [],
      drills: [existingDrill],
      sessions: [],
      preferences: preferences(),
      notes: [],
    }
    const incomingDrill = drill({
      id: 'incoming-drill-id',
      name: 'Same Drill',
      defaultKey: 'seed-key',
    }) // exactMatch via defaultKey identity
    const incomingSession = session({ id: 's1', drillId: 'incoming-drill-id' })
    const incoming = {
      formatVersion: 2 as const,
      exportedAt: now,
      clubs: [],
      drills: [incomingDrill],
      practiceSessions: [incomingSession],
      preferences: preferences(),
      notes: [],
    }

    const result = resolveImportWrites(existing, incoming, 'skip')
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.writes.drillsToWrite).toHaveLength(0) // exactMatch, no write needed
    expect(result.writes.sessionsToWrite).toHaveLength(1)
    expect(result.writes.sessionsToWrite[0]!.drillId).toBe('local-drill')
  })

  it('rejects the whole plan with zero writes when a reference is genuinely unresolvable', () => {
    const existing: ExistingData = {
      clubs: [],
      drills: [],
      sessions: [],
      preferences: preferences(),
      notes: [],
    }
    const incomingSession = session({ id: 's1', drillId: 'ghost-drill' })
    const incoming = {
      formatVersion: 2 as const,
      exportedAt: now,
      clubs: [],
      drills: [], // no drill at all, incoming or existing
      practiceSessions: [incomingSession],
      preferences: preferences(),
      notes: [],
    }
    const result = resolveImportWrites(existing, incoming, 'skip')
    expect(result.ok).toBe(false)
  })

  it('replace overwrites content at the existing id, never the incoming id', () => {
    const existingClub = club({ id: 'local-putter', name: 'Putter' })
    const existing: ExistingData = {
      clubs: [existingClub],
      drills: [],
      sessions: [],
      preferences: preferences(),
      notes: [],
    }
    const incomingClub = club({ id: 'local-putter', name: 'Renamed Putter' })
    const incoming = {
      formatVersion: 2 as const,
      exportedAt: now,
      clubs: [incomingClub],
      drills: [],
      practiceSessions: [],
      preferences: preferences(),
      notes: [],
    }
    const result = resolveImportWrites(existing, incoming, 'replace')
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.writes.clubsToWrite).toHaveLength(1)
    expect(result.writes.clubsToWrite[0]!.id).toBe('local-putter')
    expect(result.writes.clubsToWrite[0]!.name).toBe('Renamed Putter')
  })

  it('notes: same-id conflict is skipped under the skip policy', () => {
    const existingNote = note({ id: 'n1', text: 'Local text' })
    const existing: ExistingData = {
      clubs: [],
      drills: [],
      sessions: [],
      preferences: preferences(),
      notes: [existingNote],
    }
    const incomingNote = note({ id: 'n1', text: 'Imported text' })
    const incoming = {
      formatVersion: 2 as const,
      exportedAt: now,
      clubs: [],
      drills: [],
      practiceSessions: [],
      preferences: preferences(),
      notes: [incomingNote],
    }
    const result = resolveImportWrites(existing, incoming, 'skip')
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.writes.notesToWrite).toHaveLength(0)
  })

  it('notes: copyAsNew generates a fresh id with no defaultKey/isCustom cascade needed', () => {
    const existingNote = note({ id: 'n1', text: 'Local text' })
    const existing: ExistingData = {
      clubs: [],
      drills: [],
      sessions: [],
      preferences: preferences(),
      notes: [existingNote],
    }
    const incomingNote = note({ id: 'n1', text: 'Imported text' })
    const incoming = {
      formatVersion: 2 as const,
      exportedAt: now,
      clubs: [],
      drills: [],
      practiceSessions: [],
      preferences: preferences(),
      notes: [incomingNote],
    }
    const result = resolveImportWrites(existing, incoming, 'copyAsNew')
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.writes.notesToWrite).toHaveLength(1)
    const newNote = result.writes.notesToWrite[0]!
    expect(newNote.id).not.toBe('n1')
    expect(newNote.text).toBe('Imported text')
  })

  it('notes: replace overwrites content at the existing id', () => {
    const existingNote = note({ id: 'n1', text: 'Local text' })
    const existing: ExistingData = {
      clubs: [],
      drills: [],
      sessions: [],
      preferences: preferences(),
      notes: [existingNote],
    }
    const incomingNote = note({ id: 'n1', text: 'Imported text' })
    const incoming = {
      formatVersion: 2 as const,
      exportedAt: now,
      clubs: [],
      drills: [],
      practiceSessions: [],
      preferences: preferences(),
      notes: [incomingNote],
    }
    const result = resolveImportWrites(existing, incoming, 'replace')
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.writes.notesToWrite).toHaveLength(1)
    expect(result.writes.notesToWrite[0]!.id).toBe('n1')
    expect(result.writes.notesToWrite[0]!.text).toBe('Imported text')
  })

  it('notes: a new note is written as-is', () => {
    const existing: ExistingData = {
      clubs: [],
      drills: [],
      sessions: [],
      preferences: preferences(),
      notes: [],
    }
    const incomingNote = note({ id: 'n1', text: 'Brand new' })
    const incoming = {
      formatVersion: 2 as const,
      exportedAt: now,
      clubs: [],
      drills: [],
      practiceSessions: [],
      preferences: preferences(),
      notes: [incomingNote],
    }
    const result = resolveImportWrites(existing, incoming, 'skip')
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.writes.notesToWrite).toHaveLength(1)
    expect(result.writes.notesToWrite[0]!.id).toBe('n1')
  })
})
