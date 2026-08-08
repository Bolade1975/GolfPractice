import type { GolfPracticeDB } from './schema'
import { DEFAULT_PREFERENCES, type Preferences } from '../domain/types'

function nowIso(): string {
  return new Date().toISOString()
}

export async function getPreferences(db: GolfPracticeDB): Promise<Preferences> {
  const existing = await db.preferences.get('singleton')
  if (existing) return existing
  const now = nowIso()
  return { ...DEFAULT_PREFERENCES, createdAt: now, updatedAt: now }
}

export async function updatePreferences(
  db: GolfPracticeDB,
  changes: Partial<Pick<Preferences, 'defaultDistanceUnit' | 'defaultProximityUnit'>>,
): Promise<Preferences> {
  const current = await getPreferences(db)
  const updated: Preferences = { ...current, ...changes, updatedAt: nowIso() }
  await db.preferences.put(updated)
  return updated
}
