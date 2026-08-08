import { describe, expect, it } from 'vitest'
import { buildDrillSnapshot } from './drillSnapshot'
import { DEFAULT_CLUBS, DEFAULT_DRILLS } from './practiceSeedData'
import type { Club, DrillDefinition } from './types'

const now = '2026-01-01T00:00:00.000Z'
const clubs: Club[] = DEFAULT_CLUBS.map((c) => ({ ...c, createdAt: now, updatedAt: now }))

function findDrill(key: string): DrillDefinition {
  const seed = DEFAULT_DRILLS.find((d) => d.defaultKey === key)
  if (!seed) throw new Error(`missing seed drill ${key}`)
  return { ...seed, createdAt: now, updatedAt: now }
}

describe('buildDrillSnapshot', () => {
  it('resolves primaryGoalOverride/secondaryGoalOverrides per selected variant', () => {
    const drill = findDrill('putting-5-7-9-11-13-15m-distance-control')

    const v6 = buildDrillSnapshot(drill, 'v6', clubs)
    expect(v6.primaryMetric.goal).toBe(15)
    expect(v6.balls).toBe(6)

    const v12 = buildDrillSnapshot(drill, 'v12', clubs)
    expect(v12.primaryMetric.goal).toBe(30)
    expect(v12.balls).toBe(12)

    const v18 = buildDrillSnapshot(drill, 'v18', clubs)
    expect(v18.primaryMetric.goal).toBe(45)
    expect(v18.balls).toBe(18)
  })

  it('resolves clubs by id and name at snapshot time', () => {
    const drill = findDrill('putting-start-line-gate')
    const snap = buildDrillSnapshot(drill, undefined, clubs)
    expect(snap.clubs).toEqual([{ id: 'putter', name: 'Putter' }])
  })

  it('carries scoring/target-zone/restart notes into the snapshot', () => {
    const drill = findDrill('chipping-three-landing-zones-10-20-30m')
    const snap = buildDrillSnapshot(drill, undefined, clubs)
    expect(snap.scoringNotes).toBe(drill.scoringNotes)
    expect(snap.targetZoneNotes).toBe(drill.targetZoneNotes)
    expect(snap.maxPossibleScore).toBe(30)
  })

  it('computes a scoringFingerprint on the snapshot', () => {
    const drill = findDrill('putting-start-line-gate')
    const snap = buildDrillSnapshot(drill, undefined, clubs)
    expect(snap.scoringFingerprint.length).toBeGreaterThan(0)
  })

  it('a later edit to the live drill does not change a previously built snapshot (deep copy semantics)', () => {
    const drill = findDrill('putting-start-line-gate')
    const snap = buildDrillSnapshot(drill, undefined, clubs)
    const originalGoal = snap.primaryMetric.goal
    drill.primaryMetric.goal = 999
    expect(snap.primaryMetric.goal).toBe(originalGoal)
  })
})
