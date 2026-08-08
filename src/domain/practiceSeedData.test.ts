import { describe, expect, it } from 'vitest'
import { DEFAULT_CLUBS, DEFAULT_DRILLS, FIXED_PUTTING_GRID_DISTRIBUTION } from './practiceSeedData'

describe('practiceSeedData', () => {
  it('has exactly 35 drills split 10/6/7/6/6 by category', () => {
    expect(DEFAULT_DRILLS).toHaveLength(35)
    const counts: Record<string, number> = {}
    for (const d of DEFAULT_DRILLS) counts[d.category] = (counts[d.category] ?? 0) + 1
    expect(counts.putting).toBe(10)
    expect(counts.pitching).toBe(6)
    expect(counts.chipping).toBe(7)
    expect(counts.bunker).toBe(6)
    expect(counts.other).toBe(6)
  })

  it('has exactly 14 default clubs, in order', () => {
    expect(DEFAULT_CLUBS).toHaveLength(14)
    expect(DEFAULT_CLUBS.map((c) => c.name)).toEqual([
      'Driver',
      '3-wood',
      '3-hybrid',
      '4-iron',
      '5-iron',
      '6-iron',
      '7-iron',
      '8-iron',
      '9-iron',
      'Pitching wedge',
      '48° wedge',
      '52° wedge',
      '58° wedge',
      'Putter',
    ])
  })

  it('every drill defaultKey is unique', () => {
    const keys = DEFAULT_DRILLS.map((d) => d.defaultKey)
    expect(new Set(keys).size).toBe(keys.length)
  })

  it('every club defaultKey is unique', () => {
    const keys = DEFAULT_CLUBS.map((c) => c.defaultKey)
    expect(new Set(keys).size).toBe(keys.length)
  })

  it('every drill has exactly one required (primary) metric', () => {
    for (const d of DEFAULT_DRILLS) {
      expect(d.primaryMetric.required).toBe(true)
      for (const s of d.secondaryMetrics) {
        expect(s.required).toBe(false)
      }
    }
  })

  it('every drill has 0-3 secondary metrics', () => {
    for (const d of DEFAULT_DRILLS) {
      expect(d.secondaryMetrics.length).toBeGreaterThanOrEqual(0)
      expect(d.secondaryMetrics.length).toBeLessThanOrEqual(3)
    }
  })

  it('every metric has a unit and a valid direction', () => {
    const validDirections = new Set(['higherIsBetter', 'lowerIsBetter'])
    for (const d of DEFAULT_DRILLS) {
      const metrics = [d.primaryMetric, ...d.secondaryMetrics]
      for (const m of metrics) {
        expect(m.unit).toBeTruthy()
        expect(validDirections.has(m.direction)).toBe(true)
      }
    }
  })

  it('every metric goal is a finite, sane numeric value where present', () => {
    for (const d of DEFAULT_DRILLS) {
      const metrics = [d.primaryMetric, ...d.secondaryMetrics]
      for (const m of metrics) {
        if (m.goal !== undefined) {
          expect(Number.isFinite(m.goal)).toBe(true)
          if (m.unit !== 'scoreToPar') {
            // scoreToPar goals can legitimately be negative (e.g. "-3 or better")
            expect(Number.isNaN(m.goal)).toBe(false)
          }
        }
      }
      for (const v of d.variants) {
        if (v.primaryGoalOverride !== undefined) {
          expect(Number.isFinite(v.primaryGoalOverride)).toBe(true)
        }
      }
    }
  })

  it('every drill has a non-empty category and description', () => {
    for (const d of DEFAULT_DRILLS) {
      expect(d.category.length).toBeGreaterThan(0)
      expect(d.description.length).toBeGreaterThan(0)
    }
  })

  it('the 5-10-15-20 foot putting challenge is fixedPuttingGrid with matching distribution', () => {
    const d = DEFAULT_DRILLS.find((x) => x.defaultKey === 'putting-5-10-15-20ft-challenge')
    expect(d).toBeDefined()
    expect(d!.entryMode).toBe('fixedPuttingGrid')
    const totalFromWidget = FIXED_PUTTING_GRID_DISTRIBUTION.reduce((sum, row) => sum + row.count, 0)
    expect(totalFromWidget).toBe(18)
    expect(d!.defaultBalls).toBe(totalFromWidget)
  })

  it('the 5-7-9-11-13-15m distance control drill has exactly 3 variants with correct goals', () => {
    const d = DEFAULT_DRILLS.find(
      (x) => x.defaultKey === 'putting-5-7-9-11-13-15m-distance-control',
    )
    expect(d).toBeDefined()
    expect(d!.variants).toHaveLength(3)
    const v6 = d!.variants.find((v) => v.id === 'v6')!
    const v12 = d!.variants.find((v) => v.id === 'v12')!
    const v18 = d!.variants.find((v) => v.id === 'v18')!
    expect(v6.balls).toBe(6)
    expect(v6.primaryGoalOverride).toBe(15)
    expect(v12.balls).toBe(12)
    expect(v12.primaryGoalOverride).toBe(30)
    expect(v18.balls).toBe(18)
    expect(v18.primaryGoalOverride).toBe(45)
    expect(d!.primaryMetric.scalesWithAttempts).toBe(true)
  })

  it('the narrowing ladder and gate-and-circle drills use generic entry mode with working notes', () => {
    const ladder = DEFAULT_DRILLS.find((x) => x.defaultKey === 'putting-2-8m-narrowing-ladder')!
    const gateCircle = DEFAULT_DRILLS.find((x) => x.defaultKey === 'putting-gate-and-circle-2-5m')!
    for (const d of [ladder, gateCircle]) {
      expect(d.entryMode).toBe('generic')
      expect(d.usesWorkingNotes).toBe(true)
    }
    expect(ladder.secondaryMetrics).toHaveLength(0)
  })

  it('no drill has an isCustom flag or is archived by default', () => {
    for (const d of DEFAULT_DRILLS) {
      expect(d.isCustom).toBe(false)
      expect(d.isArchived).toBe(false)
    }
  })
})
