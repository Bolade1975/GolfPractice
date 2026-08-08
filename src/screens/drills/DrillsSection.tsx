import { useState } from 'react'
import { DrillListScreen } from './DrillListScreen'
import { DrillDetailScreen } from './DrillDetailScreen'
import { DrillEditScreen } from './DrillEditScreen'
import { SessionSetupScreen } from './session/SessionSetupScreen'
import { SessionEntryScreen } from './session/SessionEntryScreen'
import type { SessionDraft } from '../../db/practiceSessionRepository'

type Mode =
  | { view: 'list' }
  | { view: 'detail'; drillId: string }
  | { view: 'edit'; drillId?: string }
  | { view: 'sessionSetup'; drillId: string }
  | { view: 'sessionEntry'; draft: SessionDraft }

export function DrillsSection() {
  const [mode, setMode] = useState<Mode>({ view: 'list' })

  if (mode.view === 'detail') {
    return (
      <DrillDetailScreen
        drillId={mode.drillId}
        onBack={() => setMode({ view: 'list' })}
        onEdit={(drillId) => setMode({ view: 'edit', drillId })}
        onStart={(drillId) => setMode({ view: 'sessionSetup', drillId })}
      />
    )
  }

  if (mode.view === 'edit') {
    return (
      <DrillEditScreen
        {...(mode.drillId !== undefined ? { drillId: mode.drillId } : {})}
        onDone={(drillId) => setMode(drillId ? { view: 'detail', drillId } : { view: 'list' })}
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
        onDone={() => setMode({ view: 'list' })}
        onCancel={() => setMode({ view: 'detail', drillId: mode.draft.drillId })}
      />
    )
  }

  return (
    <DrillListScreen
      onSelect={(drillId) => setMode({ view: 'detail', drillId })}
      onCreate={() => setMode({ view: 'edit' })}
    />
  )
}
