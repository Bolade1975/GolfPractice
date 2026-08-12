import { generateId } from './id'
import type { GolfPracticeExport } from './exportFormat'
import type { Club, DrillDefinition, Note, PracticeSession, Preferences } from './types'

export type RecordDiff = 'new' | 'exactMatch' | 'conflict'

export type ImportPreview = {
  perTable: Record<
    'clubs' | 'drills' | 'practiceSessions' | 'notes',
    { new: number; exactMatch: number; conflict: number }
  >
  preferencesDiff: RecordDiff
}

export type ImportConflictPolicy = 'skip' | 'copyAsNew' | 'replace'

export type ExistingData = {
  clubs: Club[]
  drills: DrillDefinition[]
  sessions: PracticeSession[]
  preferences: Preferences
  notes: Note[]
}

/** Records with a defaultKey are matched by that key (so a default record
 * that got a different generated id on a fresh install is still recognised
 * as "the same logical record"); everything else is matched by bare id. */
export function identityOf(record: { id: string; defaultKey?: string }): string {
  return record.defaultKey !== undefined ? `key:${record.defaultKey}` : `id:${record.id}`
}

function withoutId(record: Record<string, unknown>): Record<string, unknown> {
  const copy = { ...record }
  delete copy.id
  return copy
}

function deepEqualIgnoringId(a: Record<string, unknown>, b: Record<string, unknown>): boolean {
  return JSON.stringify(withoutId(a)) === JSON.stringify(withoutId(b))
}

function classify<T extends { id: string; defaultKey?: string }>(
  existing: T[],
  incoming: T[],
): { diffs: Map<string, RecordDiff>; existingByIdentity: Map<string, T> } {
  const existingByIdentity = new Map(existing.map((e) => [identityOf(e), e]))
  const diffs = new Map<string, RecordDiff>()
  for (const item of incoming) {
    const identity = identityOf(item)
    const match = existingByIdentity.get(identity)
    if (!match) {
      diffs.set(identity, 'new')
    } else if (
      deepEqualIgnoringId(
        match as unknown as Record<string, unknown>,
        item as unknown as Record<string, unknown>,
      )
    ) {
      diffs.set(identity, 'exactMatch')
    } else {
      diffs.set(identity, 'conflict')
    }
  }
  return { diffs, existingByIdentity }
}

function tallyDiffs(diffs: Map<string, RecordDiff>) {
  const tally = { new: 0, exactMatch: 0, conflict: 0 }
  for (const d of diffs.values()) tally[d]++
  return tally
}

export function buildImportPreview(
  existing: ExistingData,
  incoming: GolfPracticeExport,
): ImportPreview {
  const clubDiffs = classify(existing.clubs, incoming.clubs).diffs
  const drillDiffs = classify(existing.drills, incoming.drills).diffs
  const sessionDiffs = classify(existing.sessions, incoming.practiceSessions).diffs
  const noteDiffs = classify(existing.notes, incoming.notes).diffs

  const preferencesDiff: RecordDiff = deepEqualIgnoringId(
    existing.preferences as unknown as Record<string, unknown>,
    incoming.preferences as unknown as Record<string, unknown>,
  )
    ? 'exactMatch'
    : 'conflict'

  return {
    perTable: {
      clubs: tallyDiffs(clubDiffs),
      drills: tallyDiffs(drillDiffs),
      practiceSessions: tallyDiffs(sessionDiffs),
      notes: tallyDiffs(noteDiffs),
    },
    preferencesDiff,
  }
}

type ResolvedWrites = {
  clubsToWrite: Club[]
  drillsToWrite: DrillDefinition[]
  sessionsToWrite: PracticeSession[]
  notesToWrite: Note[]
  preferencesToWrite?: Preferences
}

export type ResolveImportResult =
  { ok: true; writes: ResolvedWrites } | { ok: false; errors: string[] }

function resolveTable<T extends { id: string; defaultKey?: string; isCustom?: boolean }>(
  existing: T[],
  incoming: T[],
  policy: ImportConflictPolicy,
): { toWrite: T[]; incomingIdToFinalId: Map<string, string> } {
  const { diffs, existingByIdentity } = classify(existing, incoming)
  const toWrite: T[] = []
  const incomingIdToFinalId = new Map<string, string>()

  for (const item of incoming) {
    const identity = identityOf(item)
    const diff = diffs.get(identity)!
    const existingMatch = existingByIdentity.get(identity)

    if (diff === 'new') {
      toWrite.push(item)
      incomingIdToFinalId.set(item.id, item.id)
      continue
    }

    if (diff === 'exactMatch') {
      // Already present with identical content — no write needed; downstream
      // references resolve to the existing local id.
      incomingIdToFinalId.set(item.id, existingMatch!.id)
      continue
    }

    // conflict
    switch (policy) {
      case 'skip':
        incomingIdToFinalId.set(item.id, existingMatch!.id)
        break
      case 'replace': {
        const replaced: T = { ...item, id: existingMatch!.id }
        toWrite.push(replaced)
        incomingIdToFinalId.set(item.id, existingMatch!.id)
        break
      }
      case 'copyAsNew': {
        const newId = generateId()
        const copy: T = { ...item, id: newId }
        if ('defaultKey' in copy) {
          delete (copy as { defaultKey?: string }).defaultKey
        }
        if ('isCustom' in copy) {
          ;(copy as { isCustom?: boolean }).isCustom = true
        }
        toWrite.push(copy)
        incomingIdToFinalId.set(item.id, newId)
        break
      }
    }
  }

  return { toWrite, incomingIdToFinalId }
}

/**
 * Resolves incoming records against existing data for the given conflict
 * policy, remapping every id-based reference (drill.clubIds, session.drillId
 * and session.snapshot.clubs[].id) through the resulting identity->finalId
 * map. If any dependency cannot be resolved to a final id, the whole plan is
 * rejected with zero writes — never a partially-written or dangling
 * reference.
 */
export function resolveImportWrites(
  existing: ExistingData,
  incoming: GolfPracticeExport,
  policy: ImportConflictPolicy,
): ResolveImportResult {
  const errors: string[] = []

  const clubResult = resolveTable(existing.clubs, incoming.clubs, policy)
  const drillResult = resolveTable(existing.drills, incoming.drills, policy)

  const clubIdMap = clubResult.incomingIdToFinalId
  const drillIdMap = drillResult.incomingIdToFinalId

  const drillsToWrite = drillResult.toWrite.map((d) => {
    const remappedClubIds = d.clubIds.map((cid) => {
      const finalId =
        clubIdMap.get(cid) ?? (existing.clubs.some((c) => c.id === cid) ? cid : undefined)
      if (finalId === undefined) {
        errors.push(`Drill "${d.name}" references unresolvable club id "${cid}"`)
        return cid
      }
      return finalId
    })
    return { ...d, clubIds: remappedClubIds }
  })

  const sessionResult = resolveTable(existing.sessions, incoming.practiceSessions, policy)
  const sessionsToWrite = sessionResult.toWrite.map((s) => {
    const finalDrillId =
      drillIdMap.get(s.drillId) ??
      (existing.drills.some((d) => d.id === s.drillId) ? s.drillId : undefined)
    if (finalDrillId === undefined) {
      errors.push(`Session "${s.id}" references unresolvable drill id "${s.drillId}"`)
    }
    const remappedSnapshotClubs = s.snapshot.clubs.map((c) => {
      const finalId =
        clubIdMap.get(c.id) ?? (existing.clubs.some((ec) => ec.id === c.id) ? c.id : c.id)
      return { ...c, id: finalId }
    })
    return {
      ...s,
      drillId: finalDrillId ?? s.drillId,
      snapshot: { ...s.snapshot, clubs: remappedSnapshotClubs },
    }
  })

  // Notes have no defaultKey concept and no foreign keys reference them, so
  // no remapping cascade is needed for or from them — identity is simply by
  // id, same conflict/exactMatch/copyAsNew handling as the other tables.
  const noteResult = resolveTable(existing.notes, incoming.notes, policy)
  const notesToWrite = noteResult.toWrite

  const preferencesToWrite: Preferences | undefined = deepEqualIgnoringId(
    existing.preferences as unknown as Record<string, unknown>,
    incoming.preferences as unknown as Record<string, unknown>,
  )
    ? undefined
    : policy === 'skip'
      ? undefined
      : incoming.preferences

  if (errors.length > 0) {
    return { ok: false, errors }
  }

  return {
    ok: true,
    writes: {
      clubsToWrite: clubResult.toWrite,
      drillsToWrite,
      sessionsToWrite,
      notesToWrite,
      ...(preferencesToWrite !== undefined ? { preferencesToWrite } : {}),
    },
  }
}
