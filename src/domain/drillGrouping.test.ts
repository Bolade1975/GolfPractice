import { describe, expect, it } from 'vitest'
import { groupByCategory } from './drillGrouping'
import { DEFAULT_DRILLS } from './practiceSeedData'
import type { DrillCategory, DrillDefinition } from './types'

function makeDrill(id: string, name: string, category: DrillCategory): DrillDefinition {
  return {
    id,
    name,
    category,
    description: '',
    clubIds: [],
    tags: [],
    isFavorite: false,
    isArchived: false,
    isCustom: true,
    entryMode: 'generic',
    usesWorkingNotes: false,
    variants: [],
    primaryMetric: {
      id: 'primary',
      label: 'Result',
      unit: 'points',
      decimals: 0,
      direction: 'higherIsBetter',
      required: true,
    },
    secondaryMetrics: [],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
}

describe('groupByCategory', () => {
  it('groups drills under category headings in Putting/Pitching/Chipping/Bunker/Other order', () => {
    const drills = [
      makeDrill('1', 'B Chip Drill', 'chipping'),
      makeDrill('2', 'A Putt Drill', 'putting'),
      makeDrill('3', 'C Other Drill', 'other'),
      makeDrill('4', 'D Bunker Drill', 'bunker'),
    ]
    const groups = groupByCategory(drills)
    expect(groups.map((g) => g.category)).toEqual(['putting', 'chipping', 'bunker', 'other'])
    expect(groups.map((g) => g.label)).toEqual(['Putting', 'Chipping', 'Bunker', 'Other'])
  })

  it('omits categories with no matching drills entirely (no empty headings)', () => {
    const drills = [makeDrill('1', 'Only Putting Drill', 'putting')]
    const groups = groupByCategory(drills)
    expect(groups).toHaveLength(1)
    expect(groups[0]?.category).toBe('putting')
  })

  it('returns no groups for an empty drill list', () => {
    expect(groupByCategory([])).toEqual([])
  })

  it('preserves the relative order of drills passed in within each category (stable partition)', () => {
    const drills = [
      makeDrill('1', 'Zebra', 'putting'),
      makeDrill('2', 'Alpha', 'putting'),
      makeDrill('3', 'Middle', 'putting'),
    ]
    const groups = groupByCategory(drills)
    expect(groups[0]?.drills.map((d) => d.id)).toEqual(['1', '2', '3'])
  })

  it('never duplicates or drops a drill: every drill appears in exactly one group', () => {
    const drills = [
      makeDrill('1', 'Putt', 'putting'),
      makeDrill('2', 'Pitch', 'pitching'),
      makeDrill('3', 'Chip', 'chipping'),
      makeDrill('4', 'Bunker', 'bunker'),
      makeDrill('5', 'Other', 'other'),
    ]
    const groups = groupByCategory(drills)
    const allIds = groups.flatMap((g) => g.drills.map((d) => d.id))
    expect(allIds.sort()).toEqual(['1', '2', '3', '4', '5'])
  })

  it('grouping the full 35-drill default catalogue produces exactly the 5 categories with the correct counts', () => {
    const groups = groupByCategory(DEFAULT_DRILLS as unknown as DrillDefinition[])
    expect(groups.map((g) => g.category)).toEqual([
      'putting',
      'pitching',
      'chipping',
      'bunker',
      'other',
    ])
    const counts = Object.fromEntries(groups.map((g) => [g.category, g.drills.length]))
    expect(counts).toEqual({ putting: 10, pitching: 6, chipping: 7, bunker: 6, other: 6 })
    const totalDrills = groups.reduce((sum, g) => sum + g.drills.length, 0)
    expect(totalDrills).toBe(35)
  })
})
