import type { GolfPracticeDB } from './schema'
import { buildDrillSnapshot } from '../domain/drillSnapshot'
import { generateId } from '../domain/id'
import { computeComparisonKey, computeIsVariation } from '../domain/practiceComparability'
import type {
  DrillCategory,
  DrillSnapshot,
  MetricResult,
  PracticeSession,
  SessionConditions,
} from '../domain/types'

function nowIso(): string {
  return new Date().toISOString()
}

export type SessionDraft = {
  drillId: string
  variantId?: string
  snapshot: DrillSnapshot
  date: string
  time: string
  clubs: { id: string; name: string }[]
  ballsUsed?: number
}

export async function startSessionDraft(
  db: GolfPracticeDB,
  input: {
    drillId: string
    variantId?: string
    overrideBalls?: number
    overrideClubIds?: string[]
  },
): Promise<SessionDraft> {
  const drill = await db.drills.get(input.drillId)
  if (!drill) throw new Error(`Drill ${input.drillId} not found`)
  const clubs = await db.clubs.toArray()
  const snapshot = buildDrillSnapshot(drill, input.variantId, clubs)

  const resolvedClubIds = input.overrideClubIds ?? snapshot.clubs.map((c) => c.id)
  const resolvedClubs = resolvedClubIds
    .map((id) => clubs.find((c) => c.id === id))
    .filter((c): c is NonNullable<typeof c> => c !== undefined)
    .map((c) => ({ id: c.id, name: c.name }))

  const now = new Date()
  const draft: SessionDraft = {
    drillId: input.drillId,
    ...(input.variantId !== undefined ? { variantId: input.variantId } : {}),
    snapshot,
    date: now.toISOString().slice(0, 10),
    time: now.toISOString().slice(11, 16),
    clubs: resolvedClubs,
    ...(input.overrideBalls !== undefined ? { ballsUsed: input.overrideBalls } : {}),
  }
  return draft
}

export type CompleteSessionInput = SessionDraft & {
  primaryResult: number
  secondaryResults: MetricResult[]
  workingNotes?: string
  conditions?: SessionConditions
  notes?: string
}

export async function completeSession(
  db: GolfPracticeDB,
  draft: CompleteSessionInput,
): Promise<PracticeSession> {
  const { isVariation, changedFields } = computeIsVariation(draft.snapshot, {
    ...(draft.ballsUsed !== undefined ? { ballsUsed: draft.ballsUsed } : {}),
    clubIds: draft.clubs.map((c) => c.id),
  })
  const comparisonKey = computeComparisonKey(draft.snapshot, draft.ballsUsed)
  const now = nowIso()
  const session: PracticeSession = {
    id: generateId(),
    drillId: draft.drillId,
    ...(draft.variantId !== undefined ? { variantId: draft.variantId } : {}),
    snapshot: draft.snapshot,
    date: draft.date,
    time: draft.time,
    clubs: draft.clubs,
    ...(draft.ballsUsed !== undefined ? { ballsUsed: draft.ballsUsed } : {}),
    primaryResult: draft.primaryResult,
    secondaryResults: draft.secondaryResults,
    comparisonKey,
    isVariation,
    ...(changedFields.length > 0 ? { changedFields } : {}),
    ...(draft.workingNotes !== undefined ? { workingNotes: draft.workingNotes } : {}),
    ...(draft.conditions !== undefined ? { conditions: draft.conditions } : {}),
    ...(draft.notes !== undefined ? { notes: draft.notes } : {}),
    excludedFromStats: false,
    createdAt: now,
    updatedAt: now,
  }
  await db.practiceSessions.add(session)
  return session
}

export type ListSessionsFilter = {
  drillId?: string
  variantId?: string
  category?: DrillCategory
  dateFrom?: string
  dateTo?: string
  clubId?: string
  includeExcluded?: boolean
  goalAchieved?: boolean
}

export async function listSessions(
  db: GolfPracticeDB,
  filter: ListSessionsFilter = {},
): Promise<PracticeSession[]> {
  let sessions = await db.practiceSessions.toArray()
  if (filter.drillId) sessions = sessions.filter((s) => s.drillId === filter.drillId)
  if (filter.variantId) sessions = sessions.filter((s) => s.variantId === filter.variantId)
  if (filter.category) sessions = sessions.filter((s) => s.snapshot.category === filter.category)
  if (filter.dateFrom) sessions = sessions.filter((s) => s.date >= filter.dateFrom!)
  if (filter.dateTo) sessions = sessions.filter((s) => s.date <= filter.dateTo!)
  if (filter.clubId) sessions = sessions.filter((s) => s.clubs.some((c) => c.id === filter.clubId))
  if (!filter.includeExcluded) sessions = sessions.filter((s) => !s.excludedFromStats)
  return sessions.sort((a, b) => `${b.date}T${b.time}`.localeCompare(`${a.date}T${a.time}`))
}

export async function getSession(
  db: GolfPracticeDB,
  id: string,
): Promise<PracticeSession | undefined> {
  return db.practiceSessions.get(id)
}

/** Edits a saved result — never touches snapshot. */
export async function updateSession(
  db: GolfPracticeDB,
  id: string,
  changes: Partial<
    Pick<
      PracticeSession,
      | 'primaryResult'
      | 'secondaryResults'
      | 'notes'
      | 'workingNotes'
      | 'conditions'
      | 'date'
      | 'time'
      | 'clubs'
      | 'ballsUsed'
    >
  >,
): Promise<PracticeSession> {
  const existing = await db.practiceSessions.get(id)
  if (!existing) throw new Error(`Session ${id} not found`)
  const updated: PracticeSession = { ...existing, ...changes, updatedAt: nowIso() }
  await db.practiceSessions.put(updated)
  return updated
}

export async function setSessionExcluded(
  db: GolfPracticeDB,
  id: string,
  excluded: boolean,
): Promise<PracticeSession> {
  return updateSessionExcluded(db, id, excluded)
}

async function updateSessionExcluded(
  db: GolfPracticeDB,
  id: string,
  excluded: boolean,
): Promise<PracticeSession> {
  const existing = await db.practiceSessions.get(id)
  if (!existing) throw new Error(`Session ${id} not found`)
  const updated: PracticeSession = { ...existing, excludedFromStats: excluded, updatedAt: nowIso() }
  await db.practiceSessions.put(updated)
  return updated
}

export async function deleteSession(db: GolfPracticeDB, id: string): Promise<void> {
  await db.practiceSessions.delete(id)
}
