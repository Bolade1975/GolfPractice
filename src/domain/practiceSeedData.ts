// The complete default catalogue: 14 clubs + 35 drills (Putting 10, Pitching
// 6, Chipping 7, Bunker 6, Other 6). Transcribed verbatim from the approved
// spec. createdAt/updatedAt are stamped at actual seed-insertion time (see
// practiceSeedRepository.ts), not stored here.
import type {
  Club,
  Difficulty,
  DrillCategory,
  DrillDefinition,
  DrillMetricDefinition,
  DrillVariant,
  Lie,
  MetricDirection,
  MetricUnit,
  CalculationKind,
  EntryMode,
} from './types'

export type SeedClub = Omit<Club, 'createdAt' | 'updatedAt'>
export type SeedDrill = Omit<DrillDefinition, 'createdAt' | 'updatedAt'>

// --- Clubs ------------------------------------------------------------
// Default clubs use their defaultKey as their id: stable and permanent by
// construction, and lets seed drills reference clubs directly without a
// generated-id remapping pass at seed-authoring time.

const CLUB_SPECS: { key: string; name: string }[] = [
  { key: 'driver', name: 'Driver' },
  { key: 'wood-3', name: '3-wood' },
  { key: 'hybrid-3', name: '3-hybrid' },
  { key: 'iron-4', name: '4-iron' },
  { key: 'iron-5', name: '5-iron' },
  { key: 'iron-6', name: '6-iron' },
  { key: 'iron-7', name: '7-iron' },
  { key: 'iron-8', name: '8-iron' },
  { key: 'iron-9', name: '9-iron' },
  { key: 'wedge-pw', name: 'Pitching wedge' },
  { key: 'wedge-48', name: '48° wedge' },
  { key: 'wedge-52', name: '52° wedge' },
  { key: 'wedge-58', name: '58° wedge' },
  { key: 'putter', name: 'Putter' },
]

export const DEFAULT_CLUBS: SeedClub[] = CLUB_SPECS.map((spec, index) => ({
  id: spec.key,
  name: spec.name,
  order: index,
  inBag: true,
  isDefault: true,
  defaultKey: spec.key,
  isArchived: false,
}))

// --- Metric-building helpers -------------------------------------------

type MetricOpts = {
  customUnitLabel?: string
  decimals?: 0 | 1
  goal?: number
  scalesWithAttempts?: boolean
  calculationKind?: CalculationKind
}

function primaryMetric(
  label: string,
  unit: MetricUnit,
  direction: MetricDirection,
  opts: MetricOpts = {},
): DrillMetricDefinition {
  return {
    id: 'primary',
    label,
    unit,
    decimals: opts.decimals ?? 0,
    direction,
    required: true,
    ...(opts.customUnitLabel !== undefined ? { customUnitLabel: opts.customUnitLabel } : {}),
    ...(opts.goal !== undefined ? { goal: opts.goal } : {}),
    ...(opts.scalesWithAttempts !== undefined
      ? { scalesWithAttempts: opts.scalesWithAttempts }
      : {}),
    ...(opts.calculationKind !== undefined ? { calculationKind: opts.calculationKind } : {}),
  }
}

function secondaryMetric(
  index: 1 | 2 | 3,
  label: string,
  unit: MetricUnit,
  direction: MetricDirection,
  opts: MetricOpts = {},
): DrillMetricDefinition {
  return {
    id: `secondary${index}`,
    label,
    unit,
    decimals: opts.decimals ?? 0,
    direction,
    required: false,
    ...(opts.customUnitLabel !== undefined ? { customUnitLabel: opts.customUnitLabel } : {}),
    ...(opts.goal !== undefined ? { goal: opts.goal } : {}),
    ...(opts.scalesWithAttempts !== undefined
      ? { scalesWithAttempts: opts.scalesWithAttempts }
      : {}),
    ...(opts.calculationKind !== undefined ? { calculationKind: opts.calculationKind } : {}),
  }
}

type DrillSpec = {
  key: string
  name: string
  category: DrillCategory
  description: string
  clubIds?: string[]
  tags: string[]
  entryMode?: EntryMode
  usesWorkingNotes?: boolean
  variants?: DrillVariant[]
  defaultVariantId?: string
  defaultBalls?: number
  distances?: number[]
  distanceUnit?: 'metres' | 'feet'
  stations?: number
  targetSize?: string
  lie?: Lie
  customLie?: string
  difficulty?: Difficulty
  customDifficulty?: string
  maxPossibleScore?: number
  scoringNotes?: string
  targetZoneNotes?: string
  restartRuleNotes?: string
  restartsAllowed?: boolean
  primaryMetric: DrillMetricDefinition
  secondaryMetrics?: DrillMetricDefinition[]
}

function drill(spec: DrillSpec): SeedDrill {
  return {
    id: spec.key,
    name: spec.name,
    category: spec.category,
    description: spec.description,
    clubIds: spec.clubIds ?? [],
    tags: spec.tags,
    isFavorite: false,
    isArchived: false,
    isCustom: false,
    defaultKey: spec.key,
    defaultVersion: 1,
    entryMode: spec.entryMode ?? 'generic',
    usesWorkingNotes: spec.usesWorkingNotes ?? false,
    variants: spec.variants ?? [],
    ...(spec.defaultVariantId !== undefined ? { defaultVariantId: spec.defaultVariantId } : {}),
    ...(spec.defaultBalls !== undefined ? { defaultBalls: spec.defaultBalls } : {}),
    ...(spec.distances !== undefined ? { distances: spec.distances } : {}),
    ...(spec.distanceUnit !== undefined ? { distanceUnit: spec.distanceUnit } : {}),
    ...(spec.stations !== undefined ? { stations: spec.stations } : {}),
    ...(spec.targetSize !== undefined ? { targetSize: spec.targetSize } : {}),
    ...(spec.lie !== undefined ? { lie: spec.lie } : {}),
    ...(spec.customLie !== undefined ? { customLie: spec.customLie } : {}),
    ...(spec.difficulty !== undefined ? { difficulty: spec.difficulty } : {}),
    ...(spec.customDifficulty !== undefined ? { customDifficulty: spec.customDifficulty } : {}),
    ...(spec.maxPossibleScore !== undefined ? { maxPossibleScore: spec.maxPossibleScore } : {}),
    ...(spec.scoringNotes !== undefined ? { scoringNotes: spec.scoringNotes } : {}),
    ...(spec.targetZoneNotes !== undefined ? { targetZoneNotes: spec.targetZoneNotes } : {}),
    ...(spec.restartRuleNotes !== undefined ? { restartRuleNotes: spec.restartRuleNotes } : {}),
    ...(spec.restartsAllowed !== undefined ? { restartsAllowed: spec.restartsAllowed } : {}),
    primaryMetric: spec.primaryMetric,
    secondaryMetrics: spec.secondaryMetrics ?? [],
  }
}

// Fixed distribution for the 5-10-15-20 Foot Putting Challenge widget. This
// is a hardcoded constant deliberately kept independent of the drill's
// editable fields — see plan section 3.4.
export const FIXED_PUTTING_GRID_DISTRIBUTION = [
  { feet: 5, count: 5 },
  { feet: 10, count: 5 },
  { feet: 15, count: 4 },
  { feet: 20, count: 4 },
] as const

// --- A. Putting (10) -----------------------------------------------------

const puttingDrills: SeedDrill[] = [
  drill({
    key: 'putting-start-line-gate',
    name: 'Start-Line Gate',
    category: 'putting',
    description: '20 putts from 1.5 metres through a narrow start-line gate.',
    clubIds: ['putter'],
    tags: ['Start line', 'Technique'],
    defaultBalls: 20,
    distances: [1.5],
    primaryMetric: primaryMetric('Successful putts through the gate', 'putts', 'higherIsBetter', {
      customUnitLabel: 'out of 20',
      goal: 17,
    }),
    secondaryMetrics: [
      secondaryMetric(1, 'Putts holed', 'putts', 'higherIsBetter', {
        customUnitLabel: 'out of 20',
      }),
      secondaryMetric(2, 'Best consecutive successes', 'putts', 'higherIsBetter'),
    ],
  }),
  drill({
    key: 'putting-1-2-3m-ladder',
    name: '1–2–3 Metre Ladder',
    category: 'putting',
    description: 'Five putts from each of 1, 2 and 3 metres; 15 total.',
    clubIds: ['putter'],
    tags: ['Distance control', 'Technique'],
    defaultBalls: 15,
    distances: [1, 2, 3],
    primaryMetric: primaryMetric('Putts holed', 'putts', 'higherIsBetter', {
      customUnitLabel: 'out of 15',
      goal: 11,
    }),
    secondaryMetrics: [
      secondaryMetric(1, 'Misses from 1 metre', 'putts', 'lowerIsBetter', { goal: 0 }),
      secondaryMetric(2, 'Putts holed from 3 metres', 'putts', 'higherIsBetter', {
        customUnitLabel: 'out of 5',
      }),
    ],
  }),
  drill({
    key: 'putting-around-the-clock',
    name: 'Around the Clock',
    category: 'putting',
    description: 'Eight positions around a hole from 1.5–2 metres.',
    clubIds: ['putter'],
    tags: ['Start line', 'Accuracy'],
    defaultBalls: 8,
    distances: [1.5, 2],
    primaryMetric: primaryMetric('Putts holed', 'putts', 'higherIsBetter', {
      customUnitLabel: 'out of 8',
      goal: 6,
    }),
    secondaryMetrics: [
      secondaryMetric(1, 'Attempts required to complete 8/8', 'attempts', 'lowerIsBetter'),
      secondaryMetric(2, 'Best consecutive putts holed', 'putts', 'higherIsBetter'),
    ],
  }),
  drill({
    key: 'putting-6-12m-distance-control',
    name: '6–12 Metre Distance Control',
    category: 'putting',
    description: 'Three putts each from 6, 9 and 12 metres; nine total.',
    clubIds: ['putter'],
    tags: ['Distance control'],
    defaultBalls: 9,
    distances: [6, 9, 12],
    primaryMetric: primaryMetric('Putts finishing within 90 cm', 'putts', 'higherIsBetter', {
      customUnitLabel: 'out of 9',
      goal: 7,
    }),
    secondaryMetrics: [
      secondaryMetric(1, 'Total leave distance', 'metres', 'lowerIsBetter'),
      secondaryMetric(2, 'Three-putts', 'putts', 'lowerIsBetter', { goal: 0 }),
    ],
  }),
  drill({
    key: 'putting-three-putt-avoidance',
    name: 'Three-Putt Avoidance',
    category: 'putting',
    description: 'Nine random first putts from 10–18 metres; hole each out.',
    clubIds: ['putter'],
    tags: ['Distance control', 'Random practice'],
    defaultBalls: 9,
    distances: [10, 18],
    primaryMetric: primaryMetric(
      'Holes completed in two putts or fewer',
      'putts',
      'higherIsBetter',
      { customUnitLabel: 'out of 9', goal: 9 },
    ),
    secondaryMetrics: [
      secondaryMetric(1, 'Three-putts', 'putts', 'lowerIsBetter', { goal: 0 }),
      secondaryMetric(2, 'Total putts', 'putts', 'lowerIsBetter', { goal: 18 }),
    ],
  }),
  drill({
    key: 'putting-pressure-ladder',
    name: 'Pressure Putting Ladder',
    category: 'putting',
    description:
      'Hole putts consecutively from 1, 1.5, 2, 2.5 and 3 metres. A miss ends that attempt; restart at 1 metre. Complete within a maximum of three attempts.',
    clubIds: ['putter'],
    tags: ['Pressure', 'Distance control'],
    distances: [1, 1.5, 2, 2.5, 3],
    restartRuleNotes: 'A miss ends the attempt; restart at 1 metre. Maximum of three attempts.',
    primaryMetric: primaryMetric('Furthest level completed', 'level', 'higherIsBetter', {
      customUnitLabel: 'level 0–5',
      goal: 5,
    }),
    secondaryMetrics: [
      secondaryMetric(1, 'Attempts used', 'attempts', 'lowerIsBetter', {
        customUnitLabel: '3 or fewer',
        goal: 3,
      }),
      secondaryMetric(2, 'Total successful putts', 'putts', 'higherIsBetter'),
    ],
  }),
  drill({
    key: 'putting-5-7-9-11-13-15m-distance-control',
    name: '5–7–9–11–13–15 Metre Distance Control',
    category: 'putting',
    description:
      'Available as 6, 12 or 18 putts: respectively one, two or three putts from each of the distances 5, 7, 9, 11, 13, 15 metres. Every putt must have a different starting position/line and change target hole. Measure the leave distance of every missed putt in feet; a holed putt counts as 0 ft of leave.',
    clubIds: ['putter'],
    tags: ['Distance control'],
    distances: [5, 7, 9, 11, 13, 15],
    variants: [
      { id: 'v6', name: '6 putts', balls: 6, primaryGoalOverride: 15 },
      { id: 'v12', name: '12 putts', balls: 12, primaryGoalOverride: 30 },
      { id: 'v18', name: '18 putts', balls: 18, primaryGoalOverride: 45 },
    ],
    defaultVariantId: 'v12',
    primaryMetric: primaryMetric(
      'Total leave distance of all attempted putts',
      'feet',
      'lowerIsBetter',
      {
        scalesWithAttempts: true,
      },
    ),
    secondaryMetrics: [
      secondaryMetric(1, 'Putts holed', 'putts', 'higherIsBetter'),
      secondaryMetric(2, 'Average leave per attempted putt', 'feet', 'lowerIsBetter', {
        calculationKind: 'avgLeavePerAttempt',
        decimals: 1,
      }),
      secondaryMetric(3, 'Longest leave', 'feet', 'lowerIsBetter'),
    ],
  }),
  drill({
    key: 'putting-5-10-15-20ft-challenge',
    name: '5–10–15–20 Foot Putting Challenge',
    category: 'putting',
    description:
      '18 putts distributed as five from 5 feet, five from 10 feet, four from 15 feet and four from 20 feet. Change starting point, line and target hole for every putt. Scoring: add the starting distance of every successfully holed putt.',
    clubIds: ['putter'],
    tags: ['Distance control', 'Random practice'],
    entryMode: 'fixedPuttingGrid',
    defaultBalls: 18,
    distances: [5, 10, 15, 20],
    distanceUnit: 'feet',
    primaryMetric: primaryMetric(
      'Combined starting distance of holed putts',
      'feet',
      'higherIsBetter',
      { goal: 75, scalesWithAttempts: false },
    ),
    secondaryMetrics: [
      secondaryMetric(1, 'Total putts holed', 'putts', 'higherIsBetter', {
        customUnitLabel: 'out of 18',
      }),
      secondaryMetric(2, '15- and 20-foot putts holed', 'putts', 'higherIsBetter', {
        customUnitLabel: 'out of 8',
      }),
    ],
  }),
  drill({
    key: 'putting-2-8m-narrowing-ladder',
    name: '2–8 Metre Narrowing Ladder',
    category: 'putting',
    description:
      "Mark 2, 4, 6 and 8 metres. Place a coin at 2, 4 and 6 metres as the near boundaries of the three gates (2–4m, 4–6m, 6–8m); the far boundaries 4, 6, 8 are fixed and never move. Start with the 2–4 metre gate, then 4–6, then 6–8, and return to 2–4 after the longest gate (cyclic). For a successful putt, the ball must stop inside the current gate. After each successful putt, that gate's starting coin moves to where the ball stopped, narrowing only that gate for its next turn. A putt short of the current near boundary, or beyond the far boundary, ends the attempt immediately. Standard goal: 9 consecutive gates cleared. An advanced goal of 12 also exists for players who complete the standard target comfortably.",
    clubIds: ['putter'],
    tags: ['Distance control', 'Pressure', 'Technique'],
    usesWorkingNotes: true,
    primaryMetric: primaryMetric('Consecutive gates cleared', 'level', 'higherIsBetter', {
      customUnitLabel: 'gates',
      goal: 9,
    }),
  }),
  drill({
    key: 'putting-gate-and-circle-2-5m',
    name: 'Gate and Circle Putting – 2 to 5 Metres',
    category: 'putting',
    description:
      'Find a relatively straight putt. Place two tees 30–40 cm in front of the ball as a narrow start-line gate. Mark 2, 3, 4 and 5 metres. Create a 45–50 cm circle behind the hole. Play three balls per distance. Success for a ball: it passes through the gate AND is either holed or stops within the circle behind the hole. Level requirements: 3/3 at 2m; 2/3 at 3m; 2/3 at 4m; 1/3 at 5m — if a requirement is missed, repeat that distance rather than restarting the whole drill. Routine: use the on-course routine; read from behind the ball; choose a precise start point 20–40cm in front; make one distance-focused practice stroke; focus on the start point during the stroke; from 3–5m a missed putt should normally finish about 30–45cm beyond the hole.',
    clubIds: ['putter'],
    tags: ['Start line', 'Distance control', 'Technique'],
    usesWorkingNotes: true,
    distances: [2, 3, 4, 5],
    restartRuleNotes:
      'If a level requirement is missed, repeat that distance rather than restarting the whole drill.',
    primaryMetric: primaryMetric('Highest distance/level completed', 'level', 'higherIsBetter', {
      customUnitLabel: 'level 0–4',
      goal: 4,
    }),
    secondaryMetrics: [
      secondaryMetric(
        1,
        'Total attempts required to complete all levels',
        'attempts',
        'lowerIsBetter',
      ),
      secondaryMetric(2, 'Successful balls', 'putts', 'higherIsBetter'),
    ],
  }),
]

// --- B. Pitching (6) -------------------------------------------------------

const pitchingDrills: SeedDrill[] = [
  drill({
    key: 'pitching-wedge-distance-ladder',
    name: 'Wedge Distance Ladder',
    category: 'pitching',
    description: 'Targets at 30, 40, 50, 60 and 70 metres; same number of balls per target.',
    clubIds: ['wedge-pw', 'wedge-48', 'wedge-52', 'wedge-58'],
    tags: ['Distance control'],
    distances: [30, 40, 50, 60, 70],
    primaryMetric: primaryMetric(
      'Average absolute carry-distance error as a percentage of target distance',
      'percent',
      'lowerIsBetter',
      { customUnitLabel: '10% or less', goal: 10, decimals: 1 },
    ),
    secondaryMetrics: [
      secondaryMetric(1, 'Balls inside the chosen target zone', 'percent', 'higherIsBetter', {
        goal: 70,
      }),
      secondaryMetric(2, 'Worst distance error', 'metres', 'lowerIsBetter'),
    ],
  }),
  drill({
    key: 'pitching-three-flight-challenge',
    name: 'Three-Flight Challenge',
    category: 'pitching',
    description:
      'Play low, medium and high trajectories to one target; three balls per flight, nine total.',
    clubIds: ['wedge-pw', 'wedge-48', 'wedge-52', 'wedge-58'],
    tags: ['Technique', 'Accuracy'],
    defaultBalls: 9,
    primaryMetric: primaryMetric(
      'Shots achieving both intended flight and target zone',
      'shots',
      'higherIsBetter',
      { customUnitLabel: 'out of 9', goal: 7 },
    ),
    secondaryMetrics: [
      secondaryMetric(1, 'Correct-flight shots', 'shots', 'higherIsBetter', {
        customUnitLabel: 'out of 9',
      }),
      secondaryMetric(2, 'Target-zone hits', 'shots', 'higherIsBetter', {
        customUnitLabel: 'out of 9',
      }),
    ],
  }),
  drill({
    key: 'pitching-random-distance',
    name: 'Random-Distance Pitching',
    category: 'pitching',
    description: 'Ten randomly selected shots from 30–80 metres.',
    clubIds: ['wedge-pw', 'wedge-48', 'wedge-52', 'wedge-58'],
    tags: ['Random practice', 'Distance control'],
    defaultBalls: 10,
    distances: [30, 80],
    primaryMetric: primaryMetric('Average proximity to hole', 'metres', 'lowerIsBetter', {
      decimals: 1,
    }),
    secondaryMetrics: [
      secondaryMetric(1, 'Shots inside 10% of starting distance', 'shots', 'higherIsBetter', {
        customUnitLabel: 'out of 10',
        goal: 7,
      }),
      secondaryMetric(2, 'Worst proximity', 'metres', 'lowerIsBetter'),
    ],
  }),
  drill({
    key: 'pitching-landing-zone-control',
    name: 'Landing-Zone Control',
    category: 'pitching',
    description: 'Ten pitches to a defined landing zone while varying trajectory as instructed.',
    clubIds: ['wedge-pw', 'wedge-48', 'wedge-52', 'wedge-58'],
    tags: ['Accuracy', 'Technique'],
    defaultBalls: 10,
    primaryMetric: primaryMetric('Landing-zone hits', 'shots', 'higherIsBetter', {
      customUnitLabel: 'out of 10',
      goal: 7,
    }),
    secondaryMetrics: [
      secondaryMetric(1, 'Balls finishing inside the target circle', 'shots', 'higherIsBetter', {
        customUnitLabel: 'out of 10',
      }),
      secondaryMetric(2, 'Shots achieving both conditions', 'shots', 'higherIsBetter', {
        customUnitLabel: 'out of 10',
      }),
    ],
  }),
  drill({
    key: 'pitching-partial-wedge-matrix',
    name: 'Partial-Wedge Matrix',
    category: 'pitching',
    description:
      'Test defined partial swing lengths with the 48°, 52° and/or 58° wedges. Keep the selected clubs and swing-length matrix consistent between sessions.',
    clubIds: ['wedge-48', 'wedge-52', 'wedge-58'],
    tags: ['Technique', 'Distance control'],
    scoringNotes:
      'Record the swing-length matrix used (e.g. hip-high, waist-high, shoulder-high per wedge) and keep it consistent between sessions.',
    primaryMetric: primaryMetric(
      "Average carry-distance deviation from the user's target matrix",
      'metres',
      'lowerIsBetter',
      { customUnitLabel: '3 m or less', goal: 3, decimals: 1 },
    ),
    secondaryMetrics: [
      secondaryMetric(1, 'Standard/overall dispersion', 'metres', 'lowerIsBetter', { decimals: 1 }),
      secondaryMetric(2, 'Combinations within tolerance', 'percent', 'higherIsBetter', {
        goal: 75,
      }),
    ],
  }),
  drill({
    key: 'pitching-up-and-down-test',
    name: 'Pitching Up-and-Down Test',
    category: 'pitching',
    description: 'Nine varied pitch shots followed by putting out.',
    clubIds: ['wedge-pw', 'wedge-48', 'wedge-52', 'wedge-58', 'putter'],
    tags: ['Up-and-down'],
    defaultBalls: 9,
    primaryMetric: primaryMetric('Up-and-downs', 'shots', 'higherIsBetter', {
      customUnitLabel: 'out of 9',
      goal: 6,
    }),
    secondaryMetrics: [
      secondaryMetric(1, 'Total strokes', 'strokes', 'lowerIsBetter', {
        customUnitLabel: '21 or fewer',
        goal: 21,
      }),
      secondaryMetric(2, 'First shots finishing within 2 metres', 'shots', 'higherIsBetter', {
        customUnitLabel: 'out of 9',
      }),
    ],
  }),
]

// --- C. Chipping (7) -------------------------------------------------------

const chippingDrills: SeedDrill[] = [
  drill({
    key: 'chipping-nine-lie-challenge',
    name: 'Nine-Lie Challenge',
    category: 'chipping',
    description: 'Nine different lies around the green; chip and putt out each ball.',
    clubIds: ['wedge-pw', 'wedge-48', 'wedge-52', 'wedge-58', 'putter'],
    tags: ['Up-and-down', 'Different lies'],
    defaultBalls: 9,
    lie: 'mixed',
    primaryMetric: primaryMetric('Up-and-downs', 'shots', 'higherIsBetter', {
      customUnitLabel: 'out of 9',
      goal: 6,
    }),
    secondaryMetrics: [
      secondaryMetric(1, 'Total strokes', 'strokes', 'lowerIsBetter', {
        customUnitLabel: '21 or fewer',
        goal: 21,
      }),
      secondaryMetric(2, 'Chips inside 2 metres', 'shots', 'higherIsBetter', {
        customUnitLabel: 'out of 9',
      }),
    ],
  }),
  drill({
    key: 'chipping-landing-spot-drill',
    name: 'Landing-Spot Drill',
    category: 'chipping',
    description: 'Ten chips through or onto a marked landing zone.',
    clubIds: ['wedge-pw', 'wedge-48', 'wedge-52', 'wedge-58'],
    tags: ['Accuracy'],
    defaultBalls: 10,
    primaryMetric: primaryMetric('Landing-zone hits', 'shots', 'higherIsBetter', {
      customUnitLabel: 'out of 10',
      goal: 7,
    }),
    secondaryMetrics: [
      secondaryMetric(1, 'Balls finishing inside the target circle', 'shots', 'higherIsBetter', {
        customUnitLabel: 'out of 10',
      }),
      secondaryMetric(2, 'Average proximity', 'metres', 'lowerIsBetter', { decimals: 1 }),
    ],
  }),
  drill({
    key: 'chipping-one-club-three-trajectory',
    name: 'One-Club, Three-Trajectory',
    category: 'chipping',
    description: 'With one chosen club, play three low, three standard and three high chips.',
    clubIds: ['wedge-52'],
    tags: ['Technique', 'Accuracy'],
    defaultBalls: 9,
    primaryMetric: primaryMetric(
      'Successful shots achieving intended trajectory and target zone',
      'shots',
      'higherIsBetter',
      { customUnitLabel: 'out of 9', goal: 7 },
    ),
    secondaryMetrics: [
      secondaryMetric(1, 'Correct-trajectory shots', 'shots', 'higherIsBetter', {
        customUnitLabel: 'out of 9',
      }),
      secondaryMetric(2, 'Target-zone hits', 'shots', 'higherIsBetter', {
        customUnitLabel: 'out of 9',
      }),
    ],
  }),
  drill({
    key: 'chipping-three-club-challenge',
    name: 'Three-Club Challenge',
    category: 'chipping',
    description:
      'Play the same target using three selected clubs, e.g. 8/9-iron, wedge and 58°. Equal attempts per club.',
    clubIds: ['iron-9', 'wedge-pw', 'wedge-58'],
    tags: ['Technique', 'Accuracy'],
    scoringNotes:
      'Proximity zones (suggested default): 2 pts inside 1m, 1 pt inside 2m, 0 pts beyond. Edit to your own zone table as needed.',
    primaryMetric: primaryMetric('Total proximity-zone points', 'points', 'higherIsBetter'),
    secondaryMetrics: [
      secondaryMetric(1, 'Best-club points', 'points', 'higherIsBetter'),
      secondaryMetric(2, 'Balls inside 2 metres', 'percent', 'higherIsBetter'),
    ],
  }),
  drill({
    key: 'chipping-short-sided-challenge',
    name: 'Short-Sided Challenge',
    category: 'chipping',
    description: 'Nine difficult, short-sided positions; chip and putt out.',
    clubIds: ['wedge-52', 'wedge-58', 'putter'],
    tags: ['Short-sided', 'Up-and-down'],
    defaultBalls: 9,
    primaryMetric: primaryMetric('Up-and-downs', 'shots', 'higherIsBetter', {
      customUnitLabel: 'out of 9',
      goal: 4,
    }),
    secondaryMetrics: [
      secondaryMetric(1, 'Total strokes', 'strokes', 'lowerIsBetter', {
        customUnitLabel: '23 or fewer',
        goal: 23,
      }),
      secondaryMetric(2, 'Chips finishing on the green', 'shots', 'higherIsBetter', {
        customUnitLabel: 'out of 9',
        goal: 9,
      }),
    ],
  }),
  drill({
    key: 'chipping-par-18',
    name: 'Par-18 Chipping',
    category: 'chipping',
    description: 'Six locations; chip and putt each as a par 3.',
    clubIds: ['wedge-pw', 'wedge-48', 'wedge-52', 'wedge-58', 'putter'],
    tags: ['Up-and-down'],
    stations: 6,
    maxPossibleScore: 18,
    primaryMetric: primaryMetric('Total strokes', 'strokes', 'lowerIsBetter', {
      customUnitLabel: '15 or fewer',
      goal: 15,
    }),
    secondaryMetrics: [
      secondaryMetric(1, 'Up-and-downs', 'shots', 'higherIsBetter', {
        customUnitLabel: 'out of 6',
        goal: 3,
      }),
      secondaryMetric(2, 'Score to par 18', 'scoreToPar', 'lowerIsBetter', {
        calculationKind: 'scoreToParFromStrokes',
      }),
    ],
  }),
  drill({
    key: 'chipping-three-landing-zones-10-20-30m',
    name: 'Three Landing Zones – 10, 20 and 30 Metres',
    category: 'chipping',
    description:
      'Play five balls from each distance (10, 20, 30 metres). Landing zone sizes: approx 1×1m from 10m; 1.5×1.5m from 20m; 2×2m from 30m. Target-circle radii around the hole: 1.5m, 2m, 3m respectively. Progression: start from a good lie, then repeat from semi-rough and uneven lies after achieving the standard. Technique: 55–60% weight on lead foot; chest slightly ahead; hands slightly ahead without excessive shaft lean; constant tempo; swing length controls distance; rotate chest through; practise three repeatable swing lengths (hands to hip height, just above hip height, slightly above waist height).',
    clubIds: ['wedge-58'],
    tags: ['Distance control', 'Accuracy'],
    defaultBalls: 15,
    distances: [10, 20, 30],
    maxPossibleScore: 30,
    targetZoneNotes:
      'Landing zones: ~1x1m at 10m, 1.5x1.5m at 20m, 2x2m at 30m. Target-circle radii around the hole: 1.5m, 2m, 3m respectively.',
    scoringNotes:
      'Per ball: 2 points if it lands in the landing zone AND finishes inside the target circle; 1 point if only one condition is met; 0 points if neither.',
    primaryMetric: primaryMetric('Total points', 'points', 'higherIsBetter', {
      customUnitLabel: 'out of 30',
      goal: 21,
    }),
    secondaryMetrics: [
      secondaryMetric(1, '10-metre points', 'points', 'higherIsBetter', {
        customUnitLabel: 'out of 10',
        goal: 8,
      }),
      secondaryMetric(2, '20-metre points', 'points', 'higherIsBetter', {
        customUnitLabel: 'out of 10',
        goal: 7,
      }),
      secondaryMetric(3, '30-metre points', 'points', 'higherIsBetter', {
        customUnitLabel: 'out of 10',
        goal: 6,
      }),
    ],
  }),
]

// --- D. Bunker (6) ----------------------------------------------------------

const bunkerDrills: SeedDrill[] = [
  drill({
    key: 'bunker-standard-conversion',
    name: 'Standard Bunker Conversion',
    category: 'bunker',
    description: 'Ten normal greenside bunker shots, then putt out if recording conversions.',
    clubIds: ['wedge-58', 'putter'],
    tags: ['Up-and-down'],
    defaultBalls: 10,
    lie: 'bunker',
    primaryMetric: primaryMetric('Shots finishing inside 2 metres', 'shots', 'higherIsBetter', {
      customUnitLabel: 'out of 10',
      goal: 7,
    }),
    secondaryMetrics: [
      secondaryMetric(1, 'Up-and-downs', 'shots', 'higherIsBetter', {
        customUnitLabel: 'out of 10',
        goal: 5,
      }),
      secondaryMetric(2, 'Successful exits onto the green', 'shots', 'higherIsBetter', {
        customUnitLabel: 'out of 10',
        goal: 10,
      }),
    ],
  }),
  drill({
    key: 'bunker-three-distance',
    name: 'Three-Distance Bunker',
    category: 'bunker',
    description: 'Three short, three medium and three long bunker shots to defined target zones.',
    clubIds: ['wedge-58'],
    tags: ['Distance control'],
    defaultBalls: 9,
    lie: 'bunker',
    primaryMetric: primaryMetric('Target-zone hits', 'shots', 'higherIsBetter', {
      customUnitLabel: 'out of 9',
      goal: 6,
    }),
    secondaryMetrics: [
      secondaryMetric(1, 'Total proximity-zone points', 'points', 'higherIsBetter'),
      secondaryMetric(2, 'Successful exits', 'shots', 'higherIsBetter', {
        customUnitLabel: 'out of 9',
        goal: 9,
      }),
    ],
  }),
  drill({
    key: 'bunker-different-lie-challenge',
    name: 'Different-Lie Challenge',
    category: 'bunker',
    description: 'Three shots each from a good lie, plugged lie and downslope lie.',
    clubIds: ['wedge-58'],
    tags: ['Different lies'],
    defaultBalls: 9,
    lie: 'bunker',
    primaryMetric: primaryMetric('Balls finishing on the green', 'shots', 'higherIsBetter', {
      customUnitLabel: 'out of 9',
      goal: 8,
    }),
    secondaryMetrics: [
      secondaryMetric(1, 'Balls inside 3 metres', 'shots', 'higherIsBetter', {
        customUnitLabel: 'out of 9',
        goal: 5,
      }),
      secondaryMetric(2, 'Successful exits by lie', 'percent', 'higherIsBetter'),
    ],
  }),
  drill({
    key: 'bunker-short-sided',
    name: 'Short-Sided Bunker',
    category: 'bunker',
    description: 'Nine bunker shots with limited green to work with.',
    clubIds: ['wedge-58'],
    tags: ['Short-sided'],
    defaultBalls: 9,
    lie: 'bunker',
    primaryMetric: primaryMetric('Balls inside 3 metres', 'shots', 'higherIsBetter', {
      customUnitLabel: 'out of 9',
      goal: 6,
    }),
    secondaryMetrics: [
      secondaryMetric(1, 'Successful exits onto the green', 'shots', 'higherIsBetter', {
        customUnitLabel: 'out of 9',
        goal: 9,
      }),
      secondaryMetric(2, 'Up-and-downs', 'shots', 'higherIsBetter', {
        customUnitLabel: 'out of 9',
        goal: 4,
      }),
    ],
  }),
  drill({
    key: 'bunker-landing-zone',
    name: 'Landing-Zone Bunker',
    category: 'bunker',
    description: 'Ten shots to a marked landing area.',
    clubIds: ['wedge-58'],
    tags: ['Accuracy'],
    defaultBalls: 10,
    lie: 'bunker',
    primaryMetric: primaryMetric('Landing-zone hits', 'shots', 'higherIsBetter', {
      customUnitLabel: 'out of 10',
      goal: 6,
    }),
    secondaryMetrics: [
      secondaryMetric(1, 'Balls inside the target circle', 'shots', 'higherIsBetter', {
        customUnitLabel: 'out of 10',
      }),
      secondaryMetric(2, 'Successful exits', 'shots', 'higherIsBetter', {
        customUnitLabel: 'out of 10',
        goal: 10,
      }),
    ],
  }),
  drill({
    key: 'bunker-par-18-test',
    name: 'Par-18 Bunker Test',
    category: 'bunker',
    description:
      'Six bunker locations; play each ball into the hole as a par 3. Standard goal 18 or fewer strokes; an advanced goal of 16 or fewer also exists.',
    clubIds: ['wedge-58', 'putter'],
    tags: ['Up-and-down'],
    stations: 6,
    lie: 'bunker',
    maxPossibleScore: 18,
    primaryMetric: primaryMetric('Total strokes', 'strokes', 'lowerIsBetter', {
      customUnitLabel: '18 or fewer',
      goal: 18,
    }),
    secondaryMetrics: [
      secondaryMetric(1, 'Up-and-downs', 'shots', 'higherIsBetter', {
        customUnitLabel: 'out of 6',
        goal: 3,
      }),
      secondaryMetric(2, 'Successful first-shot exits', 'shots', 'higherIsBetter', {
        customUnitLabel: 'out of 6',
        goal: 6,
      }),
    ],
  }),
]

// --- E. Other (6) -----------------------------------------------------------

const otherDrills: SeedDrill[] = [
  drill({
    key: 'other-short-game-combine',
    name: 'Short-Game Combine',
    category: 'other',
    description:
      'A configurable but saved mix of chip, pitch and bunker stations using defined proximity scoring zones.',
    clubIds: ['wedge-pw', 'wedge-48', 'wedge-52', 'wedge-58', 'putter'],
    tags: ['Random practice'],
    scoringNotes:
      'Suggested default zone table: 3 pts holed, 2 pts inside 1m, 1 pt inside 2m, 0 pts beyond. Edit to your own scoring table as needed.',
    primaryMetric: primaryMetric('Total proximity points', 'points', 'higherIsBetter', {
      goal: 20,
    }),
    secondaryMetrics: [
      secondaryMetric(1, 'Balls inside 2 metres', 'percent', 'higherIsBetter'),
      secondaryMetric(2, 'Up-and-downs after putting out', 'percent', 'higherIsBetter'),
    ],
  }),
  drill({
    key: 'other-par-27-short-game-test',
    name: 'Par-27 Short-Game Test',
    category: 'other',
    description: 'Nine mixed short-game positions, each played into the hole as par 3.',
    clubIds: ['wedge-pw', 'wedge-48', 'wedge-52', 'wedge-58', 'putter'],
    tags: ['Up-and-down', 'Random practice'],
    stations: 9,
    maxPossibleScore: 27,
    primaryMetric: primaryMetric('Total strokes', 'strokes', 'lowerIsBetter', {
      customUnitLabel: '24 or fewer',
      goal: 24,
    }),
    secondaryMetrics: [
      secondaryMetric(1, 'Up-and-downs', 'shots', 'higherIsBetter', {
        customUnitLabel: 'out of 9',
        goal: 5,
      }),
      secondaryMetric(2, 'Score to par 27', 'scoreToPar', 'lowerIsBetter', {
        calculationKind: 'scoreToParFromStrokes',
        goal: -3,
      }),
    ],
  }),
  drill({
    key: 'other-worst-ball-short-game',
    name: 'Worst-Ball Short Game',
    category: 'other',
    description:
      'At each of nine mixed positions, play two balls and continue with the worse result until holed.',
    clubIds: ['wedge-pw', 'wedge-48', 'wedge-52', 'wedge-58', 'putter'],
    tags: ['Pressure', 'Random practice'],
    stations: 9,
    primaryMetric: primaryMetric('Total strokes for nine holes', 'strokes', 'lowerIsBetter', {
      customUnitLabel: '27 or fewer',
      goal: 27,
    }),
    secondaryMetrics: [
      secondaryMetric(1, 'Worst-ball up-and-downs', 'shots', 'higherIsBetter', {
        customUnitLabel: 'out of 9',
        goal: 4,
      }),
      secondaryMetric(2, 'Double bogeys or worse', 'stations', 'lowerIsBetter', { goal: 0 }),
    ],
  }),
  drill({
    key: 'other-one-ball-random-challenge',
    name: 'One-Ball Random Challenge',
    category: 'other',
    description: 'One attempt from each of 18 changing short-game situations; putt out.',
    clubIds: ['wedge-pw', 'wedge-48', 'wedge-52', 'wedge-58', 'putter'],
    tags: ['Random practice', 'Up-and-down'],
    stations: 18,
    primaryMetric: primaryMetric('Up-and-downs', 'shots', 'higherIsBetter', {
      customUnitLabel: 'out of 18',
      goal: 10,
    }),
    secondaryMetrics: [
      secondaryMetric(1, 'Total strokes', 'strokes', 'lowerIsBetter', {
        customUnitLabel: '44 or fewer',
        goal: 44,
      }),
      secondaryMetric(2, 'First shots inside 2 metres', 'shots', 'higherIsBetter', {
        customUnitLabel: 'out of 18',
      }),
    ],
  }),
  drill({
    key: 'other-pre-round-short-game-test',
    name: 'Pre-Round Short-Game Test',
    category: 'other',
    description:
      'A compact, editable routine combining short putting, long-putt distance control, chipping and bunker play. Keep the setup consistent between sessions.',
    clubIds: ['wedge-pw', 'wedge-58', 'putter'],
    tags: ['Warm-up'],
    scoringNotes:
      'Suggested points table: short putting station 5 pts, long-putt station 5 pts, chipping station 5 pts, bunker station 5 pts (20 pts total). Edit to your own routine as needed.',
    primaryMetric: primaryMetric('Total readiness points', 'points', 'higherIsBetter', {
      goal: 20,
    }),
    secondaryMetrics: [
      secondaryMetric(1, 'Readiness rating', 'level', 'higherIsBetter', {
        customUnitLabel: 'level 1–5',
        goal: 4,
      }),
      secondaryMetric(2, 'Failed stations', 'stations', 'lowerIsBetter', { goal: 0 }),
    ],
  }),
  drill({
    key: 'other-consecutive-success-challenge',
    name: 'Consecutive-Success Challenge',
    category: 'other',
    description:
      'Choose a shot and a success condition, then continue until reaching a defined number of consecutive successes. Default target: five consecutive successes.',
    clubIds: [],
    tags: ['Pressure', 'Technique'],
    primaryMetric: primaryMetric(
      'Attempts required to reach the streak',
      'attempts',
      'lowerIsBetter',
      {
        customUnitLabel: '10 or fewer',
        goal: 10,
      },
    ),
    secondaryMetrics: [
      secondaryMetric(1, 'Best streak', 'shots', 'higherIsBetter', {
        customUnitLabel: 'successes',
        goal: 5,
      }),
      secondaryMetric(2, 'Total successes', 'shots', 'higherIsBetter'),
    ],
  }),
]

export const DEFAULT_DRILLS: SeedDrill[] = [
  ...puttingDrills,
  ...pitchingDrills,
  ...chippingDrills,
  ...bunkerDrills,
  ...otherDrills,
]
