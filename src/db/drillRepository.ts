import type { GolfPracticeDB } from './schema'
import { generateId } from '../domain/id'
import { FIXED_PUTTING_GRID_DISTRIBUTION } from '../domain/practiceSeedData'
import type { DrillCategory, DrillDefinition } from '../domain/types'

function nowIso(): string {
  return new Date().toISOString()
}

export type ListDrillsFilter = {
  category?: DrillCategory
  tag?: string
  clubId?: string
  favoritesOnly?: boolean
  includeArchived?: boolean
  search?: string
}

export async function listDrills(
  db: GolfPracticeDB,
  filter: ListDrillsFilter = {},
): Promise<DrillDefinition[]> {
  let drills = await db.drills.toArray()
  if (!filter.includeArchived) drills = drills.filter((d) => !d.isArchived)
  if (filter.category) drills = drills.filter((d) => d.category === filter.category)
  if (filter.tag) drills = drills.filter((d) => d.tags.includes(filter.tag!))
  if (filter.clubId) drills = drills.filter((d) => d.clubIds.includes(filter.clubId!))
  if (filter.favoritesOnly) drills = drills.filter((d) => d.isFavorite)
  if (filter.search) {
    const q = filter.search.toLowerCase()
    drills = drills.filter(
      (d) => d.name.toLowerCase().includes(q) || d.description.toLowerCase().includes(q),
    )
  }
  return drills.sort((a, b) => a.name.localeCompare(b.name))
}

export async function getDrill(
  db: GolfPracticeDB,
  id: string,
): Promise<DrillDefinition | undefined> {
  return db.drills.get(id)
}

export async function createCustomDrill(
  db: GolfPracticeDB,
  input: Omit<
    DrillDefinition,
    'id' | 'createdAt' | 'updatedAt' | 'isCustom' | 'defaultKey' | 'isArchived'
  >,
): Promise<DrillDefinition> {
  const now = nowIso()
  const drillRecord: DrillDefinition = {
    ...input,
    id: generateId(),
    isCustom: true,
    isArchived: false,
    createdAt: now,
    updatedAt: now,
  }
  await db.drills.add(drillRecord)
  return drillRecord
}

/** Determines whether the incoming update would break the fixedPuttingGrid
 * widget's assumption (distances/ball-count no longer match the hardcoded
 * 5/5/4/4 distribution) — if so, entryMode reverts to 'generic'. */
function computeEntryModeAfterEdit(
  existing: DrillDefinition,
  changes: Partial<DrillDefinition>,
): DrillDefinition['entryMode'] {
  if (existing.entryMode !== 'fixedPuttingGrid') return changes.entryMode ?? existing.entryMode
  const nextDistances = changes.distances ?? existing.distances
  const nextBalls = changes.defaultBalls ?? existing.defaultBalls
  const expectedDistances = FIXED_PUTTING_GRID_DISTRIBUTION.map((r) => r.feet)
  const expectedBalls = FIXED_PUTTING_GRID_DISTRIBUTION.reduce((sum, r) => sum + r.count, 0)
  const distancesMatch =
    nextDistances !== undefined &&
    nextDistances.length === expectedDistances.length &&
    nextDistances.every((d, i) => d === expectedDistances[i])
  const ballsMatch = nextBalls === expectedBalls
  return distancesMatch && ballsMatch ? 'fixedPuttingGrid' : 'generic'
}

/** Rejects mutation of id/defaultKey/isCustom. */
export async function updateDrill(
  db: GolfPracticeDB,
  id: string,
  changes: Partial<Omit<DrillDefinition, 'id' | 'defaultKey' | 'isCustom' | 'createdAt'>>,
): Promise<DrillDefinition> {
  const existing = await db.drills.get(id)
  if (!existing) throw new Error(`Drill ${id} not found`)
  const entryMode = computeEntryModeAfterEdit(existing, changes)
  const updated: DrillDefinition = { ...existing, ...changes, entryMode, updatedAt: nowIso() }
  await db.drills.put(updated)
  return updated
}

export async function duplicateDrill(db: GolfPracticeDB, id: string): Promise<DrillDefinition> {
  const existing = await db.drills.get(id)
  if (!existing) throw new Error(`Drill ${id} not found`)
  const now = nowIso()
  const copy: DrillDefinition = {
    ...existing,
    id: generateId(),
    name: `${existing.name} (copy)`,
    isCustom: true,
    isFavorite: false,
    isArchived: false,
    createdAt: now,
    updatedAt: now,
  }
  delete copy.defaultKey
  await db.drills.add(copy)
  return copy
}

export async function setDrillFavorite(
  db: GolfPracticeDB,
  id: string,
  isFavorite: boolean,
): Promise<DrillDefinition> {
  const existing = await db.drills.get(id)
  if (!existing) throw new Error(`Drill ${id} not found`)
  const updated: DrillDefinition = { ...existing, isFavorite, updatedAt: nowIso() }
  await db.drills.put(updated)
  return updated
}

export async function setDrillArchived(
  db: GolfPracticeDB,
  id: string,
  isArchived: boolean,
): Promise<DrillDefinition> {
  const existing = await db.drills.get(id)
  if (!existing) throw new Error(`Drill ${id} not found`)
  const updated: DrillDefinition = { ...existing, isArchived, updatedAt: nowIso() }
  await db.drills.put(updated)
  return updated
}

export class DrillInUseError extends Error {
  constructor(public referencingSessionCount: number) {
    super(`Cannot delete: ${referencingSessionCount} session(s) reference this drill.`)
    this.name = 'DrillInUseError'
  }
}

/** Only permitted for isCustom:true drills with zero referencing sessions.
 * Default drills can never be permanently deleted — use setDrillArchived. */
export async function deleteDrillDefinition(db: GolfPracticeDB, id: string): Promise<void> {
  const existing = await db.drills.get(id)
  if (!existing) return
  if (!existing.isCustom) {
    throw new Error('Default drills can only be archived, never permanently deleted.')
  }
  const sessions = await db.practiceSessions.where('drillId').equals(id).count()
  if (sessions > 0) {
    throw new DrillInUseError(sessions)
  }
  await db.drills.delete(id)
}
