import { useState } from 'react'
import { PracticeHomeScreen } from './PracticeHomeScreen'
import { DrillDetailScreen } from '../drills/DrillDetailScreen'
import { SessionSetupScreen } from '../drills/session/SessionSetupScreen'
import { SessionEntryScreen } from '../drills/session/SessionEntryScreen'
import type { SessionDraft } from '../../db/practiceSessionRepository'

type Mode =
  | { view: 'home' }
  | { view: 'detail'; drillId: string }
  | { view: 'sessionSetup'; drillId: string }
  | { view: 'sessionEntry'; draft: SessionDraft }

export function PracticeSection() {
  const [mode, setMode] = useState<Mode>({ view: 'home' })

  if (mode.view === 'detail') {
    return (
      <DrillDetailScreen
        drillId={mode.drillId}
        onBack={() => setMode({ view: 'home' })}
        onStart={(drillId) => setMode({ view: 'sessionSetup', drillId })}
      />
    )
  }

  if (mode.view === 'sessionSetup') {
    return (
      <SessionSetupScreen
        drillId={mode.drillId}
        onBack={() => setMode({ view: 'detail', drillId: mode.drillId })}
        onStart={(draft) => setMode({ view: 'sessionEntry', draft })}
      />
    )
  }

  if (mode.view === 'sessionEntry') {
    return (
      <SessionEntryScreen
        draft={mode.draft}
        onDone={() => setMode({ view: 'home' })}
        onCancel={() => setMode({ view: 'detail', drillId: mode.draft.drillId })}
      />
    )
  }

  return <PracticeHomeScreen onSelectDrill={(drillId) => setMode({ view: 'detail', drillId })} />
}
