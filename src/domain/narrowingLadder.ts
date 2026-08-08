// 2–8 Metre Narrowing Ladder algorithm — exact rules per plan section 8.
// v1 ships with a manual "consecutive gates cleared" number entry, but this
// pure, fully tested algorithm exists so the rules are unambiguous and ready
// for a future interactive step recorder.

export type GateId = '2-4' | '4-6' | '6-8'
export const GATE_ORDER: readonly GateId[] = ['2-4', '4-6', '6-8']
export const FAR_BOUNDARY: Record<GateId, number> = { '2-4': 4, '4-6': 6, '6-8': 8 }
export const INITIAL_NEAR: Record<GateId, number> = { '2-4': 2, '4-6': 4, '6-8': 6 }

export type LadderState = {
  nearBoundary: Record<GateId, number> // moves narrower on each success
  gateIndex: number // index into GATE_ORDER, cycles 0→1→2→0…
  consecutiveCleared: number
}

export function initialLadderState(): LadderState {
  return { nearBoundary: { ...INITIAL_NEAR }, gateIndex: 0, consecutiveCleared: 0 }
}

export type PuttOutcome = 'cleared' | 'short' | 'long'

/** stopPosition: where the ball finished, in metres from the putter. */
export function applyPutt(
  state: LadderState,
  stopPosition: number,
): { outcome: PuttOutcome; nextState: LadderState; ended: boolean } {
  const gate = GATE_ORDER[state.gateIndex]!
  const near = state.nearBoundary[gate]
  const far = FAR_BOUNDARY[gate]
  if (stopPosition < near) return { outcome: 'short', nextState: state, ended: true }
  if (stopPosition > far) return { outcome: 'long', nextState: state, ended: true }
  const nextNear = { ...state.nearBoundary, [gate]: stopPosition }
  const nextGateIndex = (state.gateIndex + 1) % GATE_ORDER.length
  return {
    outcome: 'cleared',
    nextState: {
      nearBoundary: nextNear,
      gateIndex: nextGateIndex,
      consecutiveCleared: state.consecutiveCleared + 1,
    },
    ended: false,
  }
}
