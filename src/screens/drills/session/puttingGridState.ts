import { FIXED_PUTTING_GRID_DISTRIBUTION } from '../../../domain/practiceSeedData'

export type PuttingGridState = boolean[][]

export function buildInitialGridState(): PuttingGridState {
  return FIXED_PUTTING_GRID_DISTRIBUTION.map((row) => Array<boolean>(row.count).fill(false))
}

export function computeGridPrimaryResult(state: PuttingGridState): number {
  return FIXED_PUTTING_GRID_DISTRIBUTION.reduce((sum, row, rowIndex) => {
    const madeCount = state[rowIndex]?.filter(Boolean).length ?? 0
    return sum + madeCount * row.feet
  }, 0)
}

export function computeGridTotalMade(state: PuttingGridState): number {
  return state.reduce((sum, row) => sum + row.filter(Boolean).length, 0)
}
