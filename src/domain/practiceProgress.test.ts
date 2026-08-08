import { describe, expect, it } from 'vitest'
import {
  comparableIncludedSessions,
  computeChangeVsPrecedingWindow,
  computeGoalSeries,
  computeGoalSuccessRate,
  computeNormalisedAverageLeave,
  computePersonalBest,
  computeRollingAverage,
} from './practiceProgress'
import type { DrillSnapshot, PracticeSession } from './types'

function snap(overrides: Partial<DrillSnapshot> = {}): DrillSnapshot {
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

type SessionOverrides = Partial<Omit<PracticeSession, 'snapshot'>> & {
  snapshot?: Partial<DrillSnapshot>
}

function session(
  id: string,
  date: string,
  primaryResult: number,
  overrides: SessionOverrides = {},
): PracticeSession {
  const { snapshot: snapshotOverride, ...rest } = overrides
  return {
    id,
    drillId: 'd1',
    snapshot: snap(snapshotOverride ?? {}),
    date,
    time: '10:00',
    clubs: [],
    primaryResult,
    secondaryResults: [],
    comparisonKey: 'k1',
    isVariation: false,
    excludedFromStats: false,
    createdAt: `${date}T10:00:00.000Z`,
    updatedAt: `${date}T10:00:00.000Z`,
    ...rest,
  }
}

describe('comparableIncludedSessions', () => {
  it('filters by comparisonKey and excludes excludedFromStats sessions', () => {
    const sessions = [
      session('s1', '2026-01-01', 5),
      session('s2', '2026-01-02', 6, { comparisonKey: 'other' }),
      session('s3', '2026-01-03', 7, { excludedFromStats: true }),
    ]
    const result = comparableIncludedSessions(sessions, 'k1')
    expect(result.map((s) => s.id)).toEqual(['s1'])
  })

  it('sorts oldest first', () => {
    const sessions = [session('s2', '2026-01-05', 1), session('s1', '2026-01-01', 2)]
    const result = comparableIncludedSessions(sessions, 'k1')
    expect(result.map((s) => s.id)).toEqual(['s1', 's2'])
  })
})

describe('computePersonalBest', () => {
  it('picks the highest result for higherIsBetter', () => {
    const sessions = [session('s1', '2026-01-01', 5), session('s2', '2026-01-02', 9)]
    expect(computePersonalBest(sessions, 'higherIsBetter')!.id).toBe('s2')
  })

  it('picks the lowest result for lowerIsBetter', () => {
    const sessions = [session('s1', '2026-01-01', 5), session('s2', '2026-01-02', 2)]
    expect(computePersonalBest(sessions, 'lowerIsBetter')!.id).toBe('s2')
  })

  it('returns undefined for an empty list', () => {
    expect(computePersonalBest([], 'higherIsBetter')).toBeUndefined()
  })
})

describe('computeRollingAverage', () => {
  it('averages the last N results', () => {
    const sessions = [
      session('s1', '2026-01-01', 2),
      session('s2', '2026-01-02', 4),
      session('s3', '2026-01-03', 6),
    ]
    expect(computeRollingAverage(sessions, 2)).toBe(5)
  })

  it('returns undefined for empty input', () => {
    expect(computeRollingAverage([], 5)).toBeUndefined()
  })
})

describe('computeChangeVsPrecedingWindow', () => {
  it('computes latest-window average minus preceding-window average', () => {
    const sessions = [
      session('s1', '2026-01-01', 2),
      session('s2', '2026-01-02', 2),
      session('s3', '2026-01-03', 6),
      session('s4', '2026-01-04', 6),
    ]
    expect(computeChangeVsPrecedingWindow(sessions, 2)).toBe(4)
  })

  it('returns undefined when there is not enough history', () => {
    const sessions = [session('s1', '2026-01-01', 2)]
    expect(computeChangeVsPrecedingWindow(sessions, 5)).toBeUndefined()
  })
})

describe('computeGoalSuccessRate', () => {
  it('computes the fraction of sessions with a goal that achieved it', () => {
    const sessions = [
      session('s1', '2026-01-01', 12), // goal 10, higherIsBetter -> achieved
      session('s2', '2026-01-02', 5), // not achieved
    ]
    expect(computeGoalSuccessRate(sessions)).toBe(0.5)
  })

  it('returns undefined when no session has a goal', () => {
    const sessions = [
      session('s1', '2026-01-01', 12, {
        snapshot: {
          primaryMetric: {
            id: 'primary',
            label: 'x',
            unit: 'points',
            decimals: 0,
            direction: 'higherIsBetter',
            required: true,
          },
        },
      }),
    ]
    expect(computeGoalSuccessRate(sessions)).toBeUndefined()
  })
})

describe('computeNormalisedAverageLeave', () => {
  it('divides primaryResult by balls for each session', () => {
    const sessions = [
      session('s1', '2026-01-01', 30, { snapshot: { balls: 6 } as Partial<DrillSnapshot> }),
      session('s2', '2026-01-02', 60, { snapshot: { balls: 12 } as Partial<DrillSnapshot> }),
    ]
    const result = computeNormalisedAverageLeave(sessions)
    expect(result.map((r) => r.value)).toEqual([5, 5])
  })
})

describe('computeGoalSeries', () => {
  it('returns a constant series when all goals match', () => {
    const sessions = [session('s1', '2026-01-01', 5), session('s2', '2026-01-02', 6)]
    const series = computeGoalSeries(sessions)
    expect(series).toEqual({ constant: true, value: 10 })
  })

  it('returns a stepped series when goals differ', () => {
    const sessions = [
      session('s1', '2026-01-01', 5, {
        snapshot: {
          primaryMetric: {
            id: 'primary',
            label: 'x',
            unit: 'points',
            decimals: 0,
            direction: 'higherIsBetter',
            required: true,
            goal: 10,
          },
        } as Partial<DrillSnapshot>,
      }),
      session('s2', '2026-01-02', 6, {
        snapshot: {
          primaryMetric: {
            id: 'primary',
            label: 'x',
            unit: 'points',
            decimals: 0,
            direction: 'higherIsBetter',
            required: true,
            goal: 15,
          },
        } as Partial<DrillSnapshot>,
      }),
    ]
    const series = computeGoalSeries(sessions)
    expect(series.constant).toBe(false)
  })
})
