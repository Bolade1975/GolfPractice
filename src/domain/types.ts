// Core domain types for GolfPractice. See the approved implementation plan
// (imperative-spinning-meerkat.md) sections 3 and the "Addendum — Corrections
// Round 2" for the authoritative shapes and rationale. This file transcribes
// them directly; do not diverge without a documented reason.

export type Club = {
  id: string // stable, permanent — never reused, never repurposed
  name: string
  order: number
  inBag: boolean
  isDefault: boolean
  defaultKey?: string // stable seed key for the 14 defaults; undefined for custom clubs
  isArchived: boolean
  createdAt: string
  updatedAt: string
}

export type DrillVariant = {
  id: string // stable within the drill, e.g. 'v6', 'v12', 'v18'
  name: string // e.g. '6 putts', '12 putts', '18 putts'
  balls?: number
  attempts?: number
  primaryGoalOverride?: number
  secondaryGoalOverrides?: Record<string, number> // keyed by metric id
  setupOverride?: string // variant-specific instructions, appended/replacing base setup text
}

export type MetricDirection = 'higherIsBetter' | 'lowerIsBetter'
export type MetricUnit =
  | 'points'
  | 'putts'
  | 'attempts'
  | 'shots'
  | 'feet'
  | 'metres'
  | 'percent'
  | 'level'
  | 'scoreToPar'
  | 'strokes'
  | 'stations'
  | 'seconds'
  | 'custom'
export type CalculationKind = 'scoreToParFromStrokes' | 'avgLeavePerAttempt'

export type DrillMetricDefinition = {
  id: string // stable within the drill: 'primary' | 'secondary1' | 'secondary2' | 'secondary3'
  label: string
  unit: MetricUnit
  customUnitLabel?: string // when unit === 'custom'
  decimals: 0 | 1
  direction: MetricDirection
  required: boolean // true only for the primary metric
  goal?: number
  /** True for raw counts/sums whose scale depends on ball count (e.g. "out
   * of 20," points, summed leave distance); false for percent/average/rate
   * metrics that are already scale-independent. Only meaningful on the
   * primary metric; used by computeComparisonKey (Addendum A1). */
  scalesWithAttempts?: boolean
  /** When set, this metric's value is derived, never manually entered — e.g.
   * "Score to par" from total strokes, or "Average leave per putt" from
   * total leave / balls. Entry screens must render calculated metrics as
   * read-only computed displays. */
  calculationKind?: CalculationKind
}

export type EntryMode = 'generic' | 'fixedPuttingGrid'

export type DrillCategory = 'putting' | 'pitching' | 'chipping' | 'bunker' | 'other'
export type Lie = 'fairway' | 'fringe' | 'rough' | 'semiRough' | 'bunker' | 'mixed' | 'custom'
export type Difficulty = 'standard' | 'advanced' | 'custom'

export type DrillDefinition = {
  id: string
  name: string
  category: DrillCategory
  description: string // instructions/execution text
  clubIds: string[]
  tags: string[]
  isFavorite: boolean
  isArchived: boolean
  isCustom: boolean
  defaultKey?: string // present only on the 35 seeded drills; stable regardless of edits
  defaultVersion?: number // catalogue shape version, for future non-destructive migrations
  entryMode: EntryMode
  usesWorkingNotes: boolean
  variants: DrillVariant[] // [] or single-entry for non-variant drills
  defaultVariantId?: string
  defaultBalls?: number // used when variants is empty
  // "More options" (collapsed in UI)
  distances?: number[]
  distanceUnit?: 'metres' | 'feet'
  stations?: number
  targetSize?: string
  lie?: Lie
  customLie?: string
  difficulty?: Difficulty
  customDifficulty?: string
  restartsAllowed?: boolean
  /** "Out of N" ceiling for the primary metric, when applicable — distinct
   * from defaultBalls since some drills' max score isn't the ball count
   * (e.g. points-based scoring). Feeds computeScoringFingerprint. */
  maxPossibleScore?: number
  scoringNotes?: string // how points/results are computed when not obvious from the metrics alone
  targetZoneNotes?: string // target/scoring-zone size definitions
  restartRuleNotes?: string // free-text elaboration beyond the restartsAllowed boolean
  primaryMetric: DrillMetricDefinition
  secondaryMetrics: DrillMetricDefinition[] // 0..3
  createdAt: string
  updatedAt: string
}

/** Everything practice-relevant about the drill AND the selected variant, as
 * they existed at completion time. Historical screens read ONLY this —
 * never the live DrillDefinition. */
export type DrillSnapshot = {
  drillId: string
  drillName: string
  category: DrillCategory
  description: string
  clubs: { id: string; name: string }[] // both id and name-at-the-time
  tags: string[]
  entryMode: EntryMode
  usesWorkingNotes: boolean
  selectedVariant?: {
    id: string
    name: string
    balls?: number
    attempts?: number
    primaryGoal?: number
    secondaryGoals?: Record<string, number>
    setupOverride?: string
  }
  balls?: number // resolved balls for this session (variant override or defaultBalls)
  distances?: number[]
  distanceUnit?: 'metres' | 'feet'
  stations?: number
  targetSize?: string
  lie?: Lie
  customLie?: string
  difficulty?: Difficulty
  customDifficulty?: string
  restartsAllowed?: boolean
  maxPossibleScore?: number
  scoringNotes?: string
  targetZoneNotes?: string
  restartRuleNotes?: string
  primaryMetric: DrillMetricDefinition // includes resolved goal (variant override applied)
  secondaryMetrics: DrillMetricDefinition[] // includes resolved goals
  /** Computed once at session-start by computeScoringFingerprint (Addendum
   * A1a) — captures exactly what the raw number means, independent of
   * name/instructions/tags/clubs/conditions/goal. Feeds comparisonKey. */
  scoringFingerprint: string
}

export type SessionConditions = {
  lie?: Lie
  customLie?: string
  surface?: 'grass' | 'artificial' | 'indoor'
  greenSpeed?: 'slow' | 'medium' | 'fast'
  stimpmeter?: number
  greenFirmness?: 'soft' | 'medium' | 'firm'
  slope?: 'flat' | 'moderate' | 'severe'
  moisture?: 'dry' | 'damp' | 'wet'
  wind?: 'calm' | 'light' | 'moderate' | 'strong'
  practiceMode?: 'technique' | 'normal' | 'pressure'
}

export type MetricResult = { metricId: string; value: number }

export type PracticeSession = {
  id: string
  drillId: string
  variantId?: string
  snapshot: DrillSnapshot
  date: string // ISO date
  time: string // HH:mm
  clubs: { id: string; name: string }[] // actually used, may differ from snapshot's clubs
  ballsUsed?: number
  primaryResult: number
  secondaryResults: MetricResult[]
  // NOTE: goalAchieved is intentionally NOT a stored field — Addendum A2
  // makes it a pure derived selector (see domain/practiceGoals.ts) so it can
  // never desync from primaryResult + the immutable snapshot's goal.
  /** Computed once at completion by computeComparisonKey (Addendum A1/A1a).
   * Two sessions are directly comparable iff their comparisonKey matches. */
  comparisonKey: string
  isVariation: boolean
  changedFields?: string[] // which setup values differed from the snapshot's defaults (balls/clubs)
  workingNotes?: string
  conditions?: SessionConditions
  notes?: string
  excludedFromStats: boolean
  createdAt: string
  updatedAt: string
}

export type Preferences = {
  id: 'singleton' // fixed key, single-row table
  defaultDistanceUnit: 'metres' | 'feet'
  defaultProximityUnit: 'metres' | 'feet'
  createdAt: string
  updatedAt: string
}

export const DEFAULT_PREFERENCES: Omit<Preferences, 'createdAt' | 'updatedAt'> = {
  id: 'singleton',
  defaultDistanceUnit: 'metres',
  defaultProximityUnit: 'metres',
}

export const DRILL_CATEGORIES: readonly DrillCategory[] = [
  'putting',
  'pitching',
  'chipping',
  'bunker',
  'other',
]

export const DRILL_TAGS = [
  'Technique',
  'Distance control',
  'Start line',
  'Accuracy',
  'Pressure',
  'Random practice',
  'Up-and-down',
  'Short-sided',
  'Different lies',
  'Warm-up',
] as const
export type DrillTag = (typeof DRILL_TAGS)[number]

// --- Notes --------------------------------------------------------------
// Deliberately NOT linked to PracticeSession in any way (no sessionId, no
// cross-references) — keeps the existing session model untouched.

export type NoteCategory =
  | 'driver'
  | 'fairwayWoods'
  | 'hybrids'
  | 'irons'
  | 'wedges'
  | 'pitching'
  | 'chipping'
  | 'bunker'
  | 'putting'
  | 'courseManagement'
  | 'mentalGame'
  | 'other'
export type NoteSource = 'proInput' | 'proFeedback' | 'ownNote'
export type Note = {
  id: string
  date: string // ISO date, editable, defaults to today at creation
  category: NoteCategory
  source: NoteSource
  title?: string
  text: string
  createdAt: string
  updatedAt: string
}
export const NOTE_CATEGORIES: readonly NoteCategory[] = [
  'driver',
  'fairwayWoods',
  'hybrids',
  'irons',
  'wedges',
  'pitching',
  'chipping',
  'bunker',
  'putting',
  'courseManagement',
  'mentalGame',
  'other',
]
export const NOTE_SOURCES: readonly NoteSource[] = ['proInput', 'proFeedback', 'ownNote']
