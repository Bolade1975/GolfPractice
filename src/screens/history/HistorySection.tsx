import { useState } from 'react'
import { HistoryListScreen } from './HistoryListScreen'
import { HistoryDetailScreen } from './HistoryDetailScreen'
import { EditSessionScreen } from './EditSessionScreen'

type Mode =
  { view: 'list' } | { view: 'detail'; sessionId: string } | { view: 'edit'; sessionId: string }

export function HistorySection() {
  const [mode, setMode] = useState<Mode>({ view: 'list' })

  if (mode.view === 'detail') {
    return (
      <HistoryDetailScreen
        sessionId={mode.sessionId}
        onBack={() => setMode({ view: 'list' })}
        onEdit={(sessionId) => setMode({ view: 'edit', sessionId })}
      />
    )
  }

  if (mode.view === 'edit') {
    return (
      <EditSessionScreen
        sessionId={mode.sessionId}
        onDone={() => setMode({ view: 'detail', sessionId: mode.sessionId })}
      />
    )
  }

  return <HistoryListScreen onSelect={(sessionId) => setMode({ view: 'detail', sessionId })} />
}
