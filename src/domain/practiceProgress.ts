// Parallel structure to a "trends.ts" style module, but written fresh and
// independent — no import from any other project. All grouping is strictly
// by PracticeSession.comparisonKey (Addendum A1/A1a), the sole exception
// being computeNormalisedAverageLeave, which intentionally crosses variant
// boundaries and must always be rendered with an explicit "Normalised" label.
import type { CalculationKind, DrillSnapshot, MetricDirection, PracticeSession } from './types'

function sortByDateTimeAsc(sessions: PracticeSession[]): PracticeSession[] {
  return [...sessions].sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`))
}

/** Sessions sharing the given comparisonKey, excluding any marked
 * excludedFromStats, sorted oldest-first. This is the base group every
 * other function in this module operates on. */
export function comparableIncludedSessions(
  all: PracticeSession[],
  comparisonKey: string,
): PracticeSession[] {
  return sortByDateTimeAsc(
    all.filter((s) => s.comparisonKey === comparisonKey && !s.excludedFromStats),
  )
}

function isBetterOrEqual(direction: MetricDirection, candidate: number, current: number): boolean {
  return direction === 'higherIsBetter' ? candidate >= current : candidate <= current
}

export function computePersonalBest(
  sessions: PracticeSession[],
  direction: MetricDirection,
): PracticeSession | undefined {
  if (sessions.length === 0) return undefined
  return sessions.reduce((best, s) =>
    isBetterOrEqual(direction, s.primaryResult, best.primaryResult) ? s : best,
  )
}

export function computeRollingAverage(
  sessions: PracticeSession[],
  count: number,
): number | undefined {
  if (sessions.length === 0 || count <= 0) return undefined
  const window = sessions.slice(-count)
  const sum = window.reduce((acc, s) => acc + s.primaryResult, 0)
  return sum / window.length
}

/** Change of the latest `windowSize` sessions' average vs. the preceding
 * `windowSize` sessions' average. Positive/negative sign always means
 * "raw numeric change"; callers combine this with MetricDirection to decide
 * whether that change represents an improvement. */
export function computeChangeVsPrecedingWindow(
  sessions: PracticeSession[],
  windowSize: number,
): number | undefined {
  if (windowSize <= 0 || sessions.length < windowSize + 1) return undefined
  const latest = sessions.slice(-windowSize)
  const preceding = sessions.slice(-(windowSize * 2), -windowSize)
  if (preceding.length === 0) return undefined
  const latestAvg = latest.reduce((a, s) => a + s.primaryResult, 0) / latest.length
  const precedingAvg = preceding.reduce((a, s) => a + s.primaryResult, 0) / preceding.length
  return latestAvg - precedingAvg
}

export function computeGoalSuccessRate(sessions: PracticeSession[]): number | undefined {
  const withGoal = sessions.filter((s) => s.snapshot.primaryMetric.goal !== undefined)
  if (withGoal.length === 0) return undefined
  const achieved = withGoal.filter((s) => {
    const goal = s.snapshot.primaryMetric.goal!
    return s.snapshot.primaryMetric.direction === 'higherIsBetter'
      ? s.primaryResult >= goal
      : s.primaryResult <= goal
  })
  return achieved.length / withGoal.length
}

export function computeCalculatedMetric(
  kind: CalculationKind,
  session: PracticeSession,
  snapshot: DrillSnapshot,
): number {
  switch (kind) {
    case 'scoreToParFromStrokes': {
      const par = snapshot.maxPossibleScore
      if (par === undefined) {
        throw new Error('scoreToParFromStrokes requires snapshot.maxPossibleScore (par)')
      }
      return session.primaryResult - par
    }
    case 'avgLeavePerAttempt': {
      const balls = snapshot.balls
      if (!balls) {
        throw new Error('avgLeavePerAttempt requires snapshot.balls')
      }
      return session.primaryResult / balls
    }
  }
}

export type TrendPoint = { date: string; value: number; sessionId: string }

/** Cross-variant normalised view for the 5-7-9-11-13-15m ladder drill: the
 * average-leave-per-attempted-putt across ALL variants of that drill,
 * regardless of ball count. Callers must render this with an explicit
 * "Normalised — average leave per attempted putt" label. */
export function computeNormalisedAverageLeave(sessions: PracticeSession[]): TrendPoint[] {
  return sortByDateTimeAsc(sessions.filter((s) => !s.excludedFromStats)).map((s) => {
    const balls = s.snapshot.balls ?? 1
    return { date: s.date, value: s.primaryResult / balls, sessionId: s.id }
  })
}

export type GoalSeries =
  | { constant: true; value: number }
  | { constant: false; points: { date: string; goal: number | undefined }[] }

/** If every session in the current range shares the same resolved goal,
 * return a single flat line; otherwise a stepped per-session series labelled
 * by the caller as "goal changed over this period" (Addendum A5). */
export function computeGoalSeries(sessions: PracticeSession[]): GoalSeries {
  const goals = sessions.map((s) => s.snapshot.primaryMetric.goal)
  const first = goals[0]
  const allSame = goals.every((g) => g === first)
  if (allSame && first !== undefined) {
    return { constant: true, value: first }
  }
  return {
    constant: false,
    points: sessions.map((s) => ({ date: s.date, goal: s.snapshot.primaryMetric.goal })),
  }
}
