import { beforeEach, describe, expect, it } from 'vitest'
import { GolfPracticeDB } from './schema'
import { ensureDefaultClubsSeeded, ensureDefaultDrillsSeeded } from './practiceSeedRepository'
import {
  completeSession,
  deleteSession,
  getSession,
  listSessions,
  setSessionExcluded,
  startSessionDraft,
  updateSession,
} from './practiceSessionRepository'
import { computeGoalAchieved } from '../domain/practiceGoals'
import { comparableIncludedSessions, computePersonalBest } from '../domain/practiceProgress'

describe('practiceSessionRepository', () => {
  let db: GolfPracticeDB

  beforeEach(async () => {
    db = new GolfPracticeDB(`test-session-${Math.random()}`)
    await ensureDefaultClubsSeeded(db)
    await ensureDefaultDrillsSeeded(db)
  })

  it('startSessionDraft resolves a snapshot with variant goal applied', async () => {
    const draft = await startSessionDraft(db, {
      drillId: 'putting-5-7-9-11-13-15m-distance-control',
      variantId: 'v6',
    })
    expect(draft.snapshot.primaryMetric.goal).toBe(15)
    expect(draft.snapshot.balls).toBe(6)
  })

  it('completeSession writes a session with a comparisonKey and no stored goalAchieved field', async () => {
    const draft = await startSessionDraft(db, { drillId: 'putting-start-line-gate' })
    const session = await completeSession(db, { ...draft, primaryResult: 18, secondaryResults: [] })
    expect(session.comparisonKey).toBeTruthy()
    expect('goalAchieved' in session).toBe(false)
    expect(computeGoalAchieved(session)).toBe(true)
  })

  it('personal best is only computed among comparable (same comparisonKey) included sessions', async () => {
    const draftA = await startSessionDraft(db, {
      drillId: 'putting-5-7-9-11-13-15m-distance-control',
      variantId: 'v6',
    })
    const sessionA = await completeSession(db, {
      ...draftA,
      primaryResult: 10,
      secondaryResults: [],
    })

    const draftB = await startSessionDraft(db, {
      drillId: 'putting-5-7-9-11-13-15m-distance-control',
      variantId: 'v12',
    })
    const sessionB = await completeSession(db, {
      ...draftB,
      primaryResult: 5,
      secondaryResults: [],
    })

    expect(sessionA.comparisonKey).not.toBe(sessionB.comparisonKey)

    const all = await listSessions(db, { includeExcluded: true })
    const groupA = comparableIncludedSessions(all, sessionA.comparisonKey)
    // lower is better for this drill
    const best = computePersonalBest(groupA, 'lowerIsBetter')
    expect(best!.id).toBe(sessionA.id)
    expect(groupA.find((s) => s.id === sessionB.id)).toBeUndefined()
  })

  it('excluded sessions are hidden from listSessions by default but remain retrievable', async () => {
    const draft = await startSessionDraft(db, { drillId: 'putting-start-line-gate' })
    const session = await completeSession(db, { ...draft, primaryResult: 18, secondaryResults: [] })
    await setSessionExcluded(db, session.id, true)
    const visible = await listSessions(db)
    expect(visible.find((s) => s.id === session.id)).toBeUndefined()
    const all = await listSessions(db, { includeExcluded: true })
    expect(all.find((s) => s.id === session.id)).toBeDefined()
  })

  it('excluded sessions never appear in comparableIncludedSessions', async () => {
    const draft = await startSessionDraft(db, { drillId: 'putting-start-line-gate' })
    const session = await completeSession(db, { ...draft, primaryResult: 18, secondaryResults: [] })
    await setSessionExcluded(db, session.id, true)
    const all = await listSessions(db, { includeExcluded: true })
    const group = comparableIncludedSessions(all, session.comparisonKey)
    expect(group).toHaveLength(0)
  })

  it('updateSession edits results but never touches snapshot', async () => {
    const draft = await startSessionDraft(db, { drillId: 'putting-start-line-gate' })
    const session = await completeSession(db, { ...draft, primaryResult: 18, secondaryResults: [] })
    const updated = await updateSession(db, session.id, { primaryResult: 19 })
    expect(updated.primaryResult).toBe(19)
    expect(updated.snapshot).toEqual(session.snapshot)
  })

  it('deleteSession removes only that row', async () => {
    const draft = await startSessionDraft(db, { drillId: 'putting-start-line-gate' })
    const session = await completeSession(db, { ...draft, primaryResult: 18, secondaryResults: [] })
    await deleteSession(db, session.id)
    expect(await getSession(db, session.id)).toBeUndefined()
  })
})
