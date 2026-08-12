import { useState } from 'react'
import { NotesSection } from '../notes/NotesSection'
import { SettingsSection } from '../settings/SettingsSection'
import { strings } from '../../strings'

type Mode = { view: 'menu' } | { view: 'notes' } | { view: 'settings' }

export function MoreSection() {
  const [mode, setMode] = useState<Mode>({ view: 'menu' })

  if (mode.view === 'notes') {
    return (
      <div>
        <button
          type="button"
          className="button button--small"
          onClick={() => setMode({ view: 'menu' })}
        >
          {strings.more.backToMenu}
        </button>
        <NotesSection />
      </div>
    )
  }

  if (mode.view === 'settings') {
    return (
      <div>
        <button
          type="button"
          className="button button--small"
          onClick={() => setMode({ view: 'menu' })}
        >
          {strings.more.backToMenu}
        </button>
        <SettingsSection />
      </div>
    )
  }

  return (
    <div>
      <h1 className="section-title">{strings.more.title}</h1>
      <div className="row-list">
        <button type="button" className="row-list__item" onClick={() => setMode({ view: 'notes' })}>
          <span>
            <span className="row-list__title">{strings.more.notes}</span>
            <br />
            <span className="row-list__meta">{strings.more.notesSubtitle}</span>
          </span>
        </button>
        <button
          type="button"
          className="row-list__item"
          onClick={() => setMode({ view: 'settings' })}
        >
          <span>
            <span className="row-list__title">{strings.more.settings}</span>
            <br />
            <span className="row-list__meta">{strings.more.settingsSubtitle}</span>
          </span>
        </button>
      </div>
    </div>
  )
}
