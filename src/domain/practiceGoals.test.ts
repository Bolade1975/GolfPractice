import { describe, expect, it } from 'vitest'
import { computeGoalAchieved } from './practiceGoals'
import type { DrillSnapshot, PracticeSession } from './types'

function baseSnapshot(overrides: Partial<DrillSnapshot> = {}): DrillSnapshot {
  return {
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
      label: 'Score',
      unit: 'points',
      decimals: 0,
      direction: 'higherIsBetter',
      required: true,
      goal: 10,
    },
    secondaryMetrics: [],
    scoringFingerprint: 'fp',
    ...overrides,
  }
}

function baseSession(overrides: Partial<PracticeSession> = {}): PracticeSession {
  return {
    id: 's1',
    drillId: 'd1',
    snapshot: baseSnapshot(),
    date: '2026-01-01',
    time: '10:00',
    clubs: [],
    primaryResult: 10,
    secondaryResults: [],
    comparisonKey: 'k',
    isVariation: false,
    excludedFromStats: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

describe('computeGoalAchieved', () => {
  it('returns undefined when there is no goal', () => {
    const primaryMetricWithoutGoal = { ...baseSnapshot().primaryMetric }
    delete primaryMetricWithoutGoal.goal
    const session = baseSession({
      snapshot: baseSnapshot({ primaryMetric: primaryMetricWithoutGoal }),
    })
    expect(computeGoalAchieved(session)).toBeUndefined()
  })

  it('higherIsBetter: achieved when result >= goal', () => {
    expect(computeGoalAchieved(baseSession({ primaryResult: 10 }))).toBe(true)
    expect(computeGoalAchieved(baseSession({ primaryResult: 9 }))).toBe(false)
    expect(computeGoalAchieved(baseSession({ primaryResult: 11 }))).toBe(true)
  })

  it('lowerIsBetter: achieved when result <= goal', () => {
    const lowerSnap = baseSnapshot({
      primaryMetric: {
        id: 'primary',
        label: 'Strokes',
        unit: 'strokes',
        decimals: 0,
        direction: 'lowerIsBetter',
        required: true,
        goal: 20,
      },
    })
    expect(computeGoalAchieved(baseSession({ snapshot: lowerSnap, primaryResult: 20 }))).toBe(true)
    expect(computeGoalAchieved(baseSession({ snapshot: lowerSnap, primaryResult: 21 }))).toBe(false)
    expect(computeGoalAchieved(baseSession({ snapshot: lowerSnap, primaryResult: 15 }))).toBe(true)
  })

  it('editing the live drill goal afterwards does not change an old session (selector reads snapshot only)', () => {
    const session = baseSession({ primaryResult: 10 })
    expect(computeGoalAchieved(session)).toBe(true)
    // Simulate a "live drill" edit elsewhere in the app raising the goal to 20 —
    // computeGoalAchieved only ever sees session.snapshot, which is untouched.
    const liveDrillGoalNow = 20
    expect(liveDrillGoalNow).not.toBe(session.snapshot.primaryMetric.goal)
    expect(computeGoalAchieved(session)).toBe(true)
  })
})
