import type { Club, DrillDefinition, Note, PracticeSession, Preferences } from './types'

export const EXPORT_FORMAT_VERSION = 2 as const

export type GolfPracticeExport = {
  formatVersion: typeof EXPORT_FORMAT_VERSION
  exportedAt: string
  clubs: Club[]
  drills: DrillDefinition[]
  practiceSessions: PracticeSession[]
  preferences: Preferences
  notes: Note[]
}
