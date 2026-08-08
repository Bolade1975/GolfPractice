import type { DrillCategory, DrillDefinition } from './types'
import { DRILL_CATEGORIES } from './types'

export const CATEGORY_LABELS: Record<DrillCategory, string> = {
  putting: 'Putting',
  pitching: 'Pitching',
  chipping: 'Chipping',
  bunker: 'Bunker',
  other: 'Other',
}

export type DrillCategoryGroup = {
  category: DrillCategory
  label: string
  drills: DrillDefinition[]
}

/** Groups drills under their category heading, in the fixed DRILL_CATEGORIES
 * order (Putting, Pitching, Chipping, Bunker, Other), preserving each
 * drill's existing relative order within its category (callers are expected
 * to pass already-sorted input, e.g. listDrills()'s name sort — this
 * function is a stable partition and never reorders within a group).
 * Categories with no matching drills are omitted entirely, so an active
 * search/filter never surfaces an empty heading. */
export function groupByCategory(drills: readonly DrillDefinition[]): DrillCategoryGroup[] {
  return DRILL_CATEGORIES.map((category) => ({
    category,
    label: CATEGORY_LABELS[category],
    drills: drills.filter((d) => d.category === category),
  })).filter((group) => group.drills.length > 0)
}
