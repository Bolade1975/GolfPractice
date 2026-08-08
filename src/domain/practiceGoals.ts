import type { PracticeSession } from './types'

/** goalAchieved is never stored (Addendum A2) — always recompute from the
 * session's immutable snapshot goal + primaryResult, so it can never desync.
 * A later edit to the live drill's goal has zero effect on old sessions. */
export function computeGoalAchieved(session: PracticeSession): boolean | undefined {
  const goal = session.snapshot.primaryMetric.goal
  if (goal === undefined) return undefined
  return session.snapshot.primaryMetric.direction === 'higherIsBetter'
    ? session.primaryResult >= goal
    : session.primaryResult <= goal
}
