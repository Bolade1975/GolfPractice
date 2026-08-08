import type { DrillDefinition, DrillSnapshot, DrillVariant, PracticeSession } from './types'

// --- Canonicalization helpers (Addendum A1a final correction) -------------

/** Trims, collapses internal whitespace, and lowercases free text so
 * purely cosmetic edits (whitespace/line breaks/case) never change the
 * scoring fingerprint. */
export function canonicalizeText(s?: string): string | undefined {
  if (s === undefined) return undefined
  return s.trim().replace(/\s+/g, ' ').toLowerCase()
}

/** Deterministic JSON serialization: object keys are sorted recursively so
 * property-insertion order never affects the output string. */
export function canonicalStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value)
  if (Array.isArray(value)) return `[${value.map(canonicalStringify).join(',')}]`
  const obj = value as Record<string, unknown>
  const keys = Object.keys(obj).sort()
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalStringify(obj[k])}`).join(',')}}`
}

/** Captures exactly what the raw primary-metric number *means* — deliberately
 * excluding name/instructions/tags/clubs/conditions/goal. See Addendum A1a. */
export function computeScoringFingerprint(drill: DrillDefinition, variant?: DrillVariant): string {
  const relevant = {
    entryMode: drill.entryMode,
    primaryUnit: drill.primaryMetric.unit,
    primaryDirection: drill.primaryMetric.direction,
    primaryDecimals: drill.primaryMetric.decimals,
    scalesWithAttempts: drill.primaryMetric.scalesWithAttempts,
    maxPossibleScore: drill.maxPossibleScore,
    stations: drill.stations,
    targetSize: drill.targetSize,
    scoringNotes: canonicalizeText(drill.scoringNotes),
    targetZoneNotes: canonicalizeText(drill.targetZoneNotes),
    balls: variant?.balls ?? drill.defaultBalls,
    attempts: variant?.attempts,
    variantSetupOverride: canonicalizeText(variant?.setupOverride),
  }
  return canonicalStringify(relevant)
}

/** Two sessions are directly comparable iff their stored comparisonKey
 * matches. Prefer this over recomputing from live data. */
export function isComparable(a: PracticeSession, b: PracticeSession): boolean {
  return a.comparisonKey === b.comparisonKey
}

export function computeComparisonKey(snapshot: DrillSnapshot, actualBalls?: number): string {
  const parts = [
    snapshot.drillId,
    snapshot.selectedVariant?.id ?? 'novariant',
    snapshot.scoringFingerprint,
  ]
  if (snapshot.primaryMetric.scalesWithAttempts) {
    parts.push(String(actualBalls ?? snapshot.balls ?? 'na'))
  }
  return parts.join('::')
}

/** isVariation is a display-only badge: true when the actual balls/clubs
 * used for a session differ from the snapshot's own resolved defaults for
 * the selected variant. It does not by itself change comparison grouping —
 * that's handled by computeComparisonKey/scalesWithAttempts. */
export function computeIsVariation(
  snapshot: DrillSnapshot,
  actual: { ballsUsed?: number; clubIds: string[] },
): { isVariation: boolean; changedFields: string[] } {
  const changedFields: string[] = []

  const expectedBalls = snapshot.balls
  if (
    expectedBalls !== undefined &&
    actual.ballsUsed !== undefined &&
    actual.ballsUsed !== expectedBalls
  ) {
    changedFields.push('balls')
  }

  const expectedClubIds = snapshot.clubs
    .map((c) => c.id)
    .slice()
    .sort()
  const actualClubIds = actual.clubIds.slice().sort()
  const clubsDiffer =
    expectedClubIds.length !== actualClubIds.length ||
    expectedClubIds.some((id, i) => id !== actualClubIds[i])
  if (expectedClubIds.length > 0 && clubsDiffer) {
    changedFields.push('clubs')
  }

  return { isVariation: changedFields.length > 0, changedFields }
}
