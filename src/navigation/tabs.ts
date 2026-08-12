import type { ComponentType } from 'react'
import { strings } from '../strings'
import { DrillsIcon, HistoryIcon, MoreIcon, PracticeIcon, ProgressIcon } from './icons'

export type TabId = 'practice' | 'drills' | 'history' | 'progress' | 'more'

export type TabDefinition = {
  id: TabId
  label: string
  icon: ComponentType<{ className?: string }>
}

export const TABS: readonly TabDefinition[] = [
  { id: 'practice', label: strings.nav.practice, icon: PracticeIcon },
  { id: 'drills', label: strings.nav.drills, icon: DrillsIcon },
  { id: 'history', label: strings.nav.history, icon: HistoryIcon },
  { id: 'progress', label: strings.nav.progress, icon: ProgressIcon },
  { id: 'more', label: strings.nav.more, icon: MoreIcon },
]
