import { describe, expect, it } from 'vitest'
import { applyPutt, initialLadderState } from './narrowingLadder'

describe('narrowingLadder', () => {
  it('starts with near boundaries at 2/4/6 and fixed far boundaries at 4/6/8', () => {
    const state = initialLadderState()
    expect(state.nearBoundary).toEqual({ '2-4': 2, '4-6': 4, '6-8': 6 })
    expect(state.gateIndex).toBe(0)
    expect(state.consecutiveCleared).toBe(0)
  })

  it('a cleared putt at the 2-4 gate moves that gate near boundary and advances to 4-6, leaving others unaffected', () => {
    const state = initialLadderState()
    const result = applyPutt(state, 3)
    expect(result.outcome).toBe('cleared')
    expect(result.ended).toBe(false)
    expect(result.nextState.nearBoundary['2-4']).toBe(3)
    expect(result.nextState.nearBoundary['4-6']).toBe(4)
    expect(result.nextState.nearBoundary['6-8']).toBe(6)
    expect(result.nextState.gateIndex).toBe(1)
    expect(result.nextState.consecutiveCleared).toBe(1)
  })

  it('cycles back to 2-4 after clearing 6-8 (not a 4th gate)', () => {
    let state = initialLadderState()
    state = applyPutt(state, 3).nextState // clear 2-4 -> gate 4-6
    state = applyPutt(state, 5).nextState // clear 4-6 -> gate 6-8
    const result = applyPutt(state, 7) // clear 6-8 -> back to 2-4
    expect(result.outcome).toBe('cleared')
    expect(result.nextState.gateIndex).toBe(0)
    expect(result.nextState.consecutiveCleared).toBe(3)
  })

  it('a putt short of the current near boundary ends the attempt without changing nearBoundary', () => {
    const state = initialLadderState()
    const result = applyPutt(state, 1.5)
    expect(result.outcome).toBe('short')
    expect(result.ended).toBe(true)
    expect(result.nextState).toBe(state)
    expect(result.nextState.nearBoundary).toEqual({ '2-4': 2, '4-6': 4, '6-8': 6 })
  })

  it('a putt beyond the far boundary ends the attempt', () => {
    const state = initialLadderState()
    const result = applyPutt(state, 4.5)
    expect(result.outcome).toBe('long')
    expect(result.ended).toBe(true)
  })

  it('a putt exactly on the near or far boundary counts as inside (inclusive)', () => {
    const state = initialLadderState()
    const onNear = applyPutt(state, 2)
    expect(onNear.outcome).toBe('cleared')
    expect(onNear.ended).toBe(false)

    const onFar = applyPutt(state, 4)
    expect(onFar.outcome).toBe('cleared')
    expect(onFar.ended).toBe(false)
  })

  it('a full simulated sequence produces the expected final consecutiveCleared', () => {
    let state = initialLadderState()
    // Clear 2-4 gate narrowing to 3, clear 4-6 narrowing to 5, then miss short on 6-8.
    let result = applyPutt(state, 3)
    expect(result.ended).toBe(false)
    state = result.nextState

    result = applyPutt(state, 5)
    expect(result.ended).toBe(false)
    state = result.nextState

    result = applyPutt(state, 5.5) // short of 6-8's near boundary (6)
    expect(result.outcome).toBe('short')
    expect(result.ended).toBe(true)
    expect(state.consecutiveCleared).toBe(2)
  })
})
