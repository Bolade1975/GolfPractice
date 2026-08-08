import { describe, expect, it } from 'vitest'
import {
  canonicalizeText,
  canonicalStringify,
  computeComparisonKey,
  computeIsVariation,
  computeScoringFingerprint,
  isComparable,
} from './practiceComparability'
import type { DrillDefinition, DrillSnapshot, PracticeSession } from './types'

function baseDrill(overrides: Partial<DrillDefinition> = {}): DrillDefinition {
  return {
    id: 'd1',
    name: 'Test Drill',
    category: 'putting',
    description: 'desc',
    clubIds: [],
    tags: [],
    isFavorite: false,
    isArchived: false,
    isCustom: false,
    entryMode: 'generic',
    usesWorkingNotes: false,
    variants: [],
    primaryMetric: {
      id: 'primary',
      label: 'Score',
      unit: 'points',
      decimals: 0,
      direction: 'higherIsBetter',
      required: true,
    },
    secondaryMetrics: [],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

function baseSnapshot(overrides: Partial<DrillSnapshot> = {}): DrillSnapshot {
  return {
    drillId: 'd1',
    drillName: 'Test Drill',
    category: 'putting',
    description: 'desc',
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
    },
    secondaryMetrics: [],
    scoringFingerprint: 'fp',
    ...overrides,
  }
}

describe('canonicalizeText', () => {
  it('trims, collapses whitespace, and lowercases', () => {
    expect(canonicalizeText('  Hello   World  \n')).toBe('hello world')
  })
  it('is undefined-preserving', () => {
    expect(canonicalizeText(undefined)).toBeUndefined()
  })
})

describe('canonicalStringify', () => {
  it('produces the same string regardless of key insertion order', () => {
    const a = canonicalStringify({ b: 1, a: 2 })
    const b = canonicalStringify({ a: 2, b: 1 })
    expect(a).toBe(b)
  })
})

describe('computeScoringFingerprint', () => {
  it('two scoringNotes differing only by whitespace/case produce the same fingerprint', () => {
    const d1 = baseDrill({ scoringNotes: 'Point per zone:  2 pts inside 1m' })
    const d2 = baseDrill({ scoringNotes: '  point per zone: 2 pts   inside 1m  ' })
    expect(computeScoringFingerprint(d1)).toBe(computeScoringFingerprint(d2))
  })

  it('two scoringNotes differing in an actual number/condition produce different fingerprints', () => {
    const d1 = baseDrill({ scoringNotes: '2 pts inside 1m' })
    const d2 = baseDrill({ scoringNotes: '3 pts inside 1m' })
    expect(computeScoringFingerprint(d1)).not.toBe(computeScoringFingerprint(d2))
  })

  it('is unaffected by name/description/tags/clubs/goal edits', () => {
    const d1 = baseDrill({ name: 'A', tags: ['x'], clubIds: ['putter'] })
    const d2 = baseDrill({
      name: 'B',
      tags: ['y', 'z'],
      clubIds: ['driver'],
      description: 'totally different',
      primaryMetric: { ...d1.primaryMetric, goal: 99 },
    })
    expect(computeScoringFingerprint(d1)).toBe(computeScoringFingerprint(d2))
  })

  it('changes when unit/direction/entryMode/maxPossibleScore/stations/targetSize changes', () => {
    const base = baseDrill({ maxPossibleScore: 10, stations: 3, targetSize: 'small' })
    const changedUnit = baseDrill({
      maxPossibleScore: 10,
      stations: 3,
      targetSize: 'small',
      primaryMetric: { ...base.primaryMetric, unit: 'feet' },
    })
    expect(computeScoringFingerprint(base)).not.toBe(computeScoringFingerprint(changedUnit))
  })
})

describe('computeComparisonKey / isComparable', () => {
  it('two sessions with the same key are comparable', () => {
    const snap = baseSnapshot()
    const key = computeComparisonKey(snap)
    const a = { comparisonKey: key } as PracticeSession
    const b = { comparisonKey: key } as PracticeSession
    expect(isComparable(a, b)).toBe(true)
  })

  it('different variant ids produce different keys', () => {
    const snapV6 = baseSnapshot({ selectedVariant: { id: 'v6', name: '6 putts' } })
    const snapV12 = baseSnapshot({ selectedVariant: { id: 'v12', name: '12 putts' } })
    expect(computeComparisonKey(snapV6)).not.toBe(computeComparisonKey(snapV12))
  })

  it('scalesWithAttempts includes actual balls in the key, forming its own group when overridden', () => {
    const snap = baseSnapshot({
      balls: 12,
      primaryMetric: {
        id: 'primary',
        label: 'Leave',
        unit: 'feet',
        decimals: 0,
        direction: 'lowerIsBetter',
        required: true,
        scalesWithAttempts: true,
      },
    })
    const defaultKey = computeComparisonKey(snap, 12)
    const overriddenKey = computeComparisonKey(snap, 15)
    expect(defaultKey).not.toBe(overriddenKey)
  })

  it('non-scaling metrics ignore actualBalls', () => {
    const snap = baseSnapshot({ balls: 18 })
    expect(computeComparisonKey(snap, 18)).toBe(computeComparisonKey(snap, 99))
  })
})

describe('computeIsVariation', () => {
  it('flags changed balls', () => {
    const snap = baseSnapshot({ balls: 10 })
    const result = computeIsVariation(snap, { ballsUsed: 12, clubIds: [] })
    expect(result.isVariation).toBe(true)
    expect(result.changedFields).toContain('balls')
  })

  it('flags changed clubs', () => {
    const snap = baseSnapshot({ clubs: [{ id: 'putter', name: 'Putter' }] })
    const result = computeIsVariation(snap, { clubIds: ['driver'] })
    expect(result.isVariation).toBe(true)
    expect(result.changedFields).toContain('clubs')
  })

  it('no variation when balls and clubs match', () => {
    const snap = baseSnapshot({ balls: 10, clubs: [{ id: 'putter', name: 'Putter' }] })
    const result = computeIsVariation(snap, { ballsUsed: 10, clubIds: ['putter'] })
    expect(result.isVariation).toBe(false)
    expect(result.changedFields).toHaveLength(0)
  })
})
