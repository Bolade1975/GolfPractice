import { computeScoringFingerprint } from './practiceComparability'
import type { Club, DrillDefinition, DrillMetricDefinition, DrillSnapshot } from './types'

// Always returns a fresh copy (never the live drill's own object) so the
// snapshot can never be mutated by a later edit to the live DrillDefinition.
function resolvePrimaryMetric(
  metric: DrillMetricDefinition,
  goalOverride: number | undefined,
): DrillMetricDefinition {
  if (goalOverride === undefined) return { ...metric }
  const resolved: DrillMetricDefinition = { ...metric, goal: goalOverride }
  return resolved
}

function resolveSecondaryMetrics(
  metrics: DrillMetricDefinition[],
  overrides: Record<string, number> | undefined,
): DrillMetricDefinition[] {
  return metrics.map((m) => {
    const override = overrides?.[m.id]
    if (override === undefined) return { ...m }
    const resolved: DrillMetricDefinition = { ...m, goal: override }
    return resolved
  })
}

/** The single place variant-goal-override resolution happens. Pure and
 * independently unit-testable, per plan section 3.5. */
export function buildDrillSnapshot(
  drill: DrillDefinition,
  variantId: string | undefined,
  clubs: Club[],
): DrillSnapshot {
  const variant = variantId ? drill.variants.find((v) => v.id === variantId) : undefined
  const resolvedClubs = drill.clubIds
    .map((id) => clubs.find((c) => c.id === id))
    .filter((c): c is Club => c !== undefined)
    .map((c) => ({ id: c.id, name: c.name }))

  const balls = variant?.balls ?? drill.defaultBalls

  const snapshot: DrillSnapshot = {
    drillId: drill.id,
    drillName: drill.name,
    category: drill.category,
    description: drill.description,
    clubs: resolvedClubs,
    tags: [...drill.tags],
    entryMode: drill.entryMode,
    usesWorkingNotes: drill.usesWorkingNotes,
    ...(variant
      ? {
          selectedVariant: {
            id: variant.id,
            name: variant.name,
            ...(variant.balls !== undefined ? { balls: variant.balls } : {}),
            ...(variant.attempts !== undefined ? { attempts: variant.attempts } : {}),
            ...(variant.primaryGoalOverride !== undefined
              ? { primaryGoal: variant.primaryGoalOverride }
              : {}),
            ...(variant.secondaryGoalOverrides !== undefined
              ? { secondaryGoals: variant.secondaryGoalOverrides }
              : {}),
            ...(variant.setupOverride !== undefined
              ? { setupOverride: variant.setupOverride }
              : {}),
          },
        }
      : {}),
    ...(balls !== undefined ? { balls } : {}),
    ...(drill.distances !== undefined ? { distances: drill.distances } : {}),
    ...(drill.distanceUnit !== undefined ? { distanceUnit: drill.distanceUnit } : {}),
    ...(drill.stations !== undefined ? { stations: drill.stations } : {}),
    ...(drill.targetSize !== undefined ? { targetSize: drill.targetSize } : {}),
    ...(drill.lie !== undefined ? { lie: drill.lie } : {}),
    ...(drill.customLie !== undefined ? { customLie: drill.customLie } : {}),
    ...(drill.difficulty !== undefined ? { difficulty: drill.difficulty } : {}),
    ...(drill.customDifficulty !== undefined ? { customDifficulty: drill.customDifficulty } : {}),
    ...(drill.restartsAllowed !== undefined ? { restartsAllowed: drill.restartsAllowed } : {}),
    ...(drill.maxPossibleScore !== undefined ? { maxPossibleScore: drill.maxPossibleScore } : {}),
    ...(drill.scoringNotes !== undefined ? { scoringNotes: drill.scoringNotes } : {}),
    ...(drill.targetZoneNotes !== undefined ? { targetZoneNotes: drill.targetZoneNotes } : {}),
    ...(drill.restartRuleNotes !== undefined ? { restartRuleNotes: drill.restartRuleNotes } : {}),
    primaryMetric: resolvePrimaryMetric(drill.primaryMetric, variant?.primaryGoalOverride),
    secondaryMetrics: resolveSecondaryMetrics(
      drill.secondaryMetrics,
      variant?.secondaryGoalOverrides,
    ),
    scoringFingerprint: computeScoringFingerprint(drill, variant),
  }

  return snapshot
}
