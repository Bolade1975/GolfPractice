import { useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/schema'
import { getPreferences, updatePreferences } from '../../db/preferencesRepository'
import { exportAllData, importData } from '../../db/exportRepository'
import { validateExportFile } from '../../domain/importValidation'
import {
  buildImportPreview,
  resolveImportWrites,
  type ImportConflictPolicy,
  type ImportPreview,
} from '../../domain/importPlan'
import type { GolfPracticeExport } from '../../domain/exportFormat'
import { strings } from '../../strings'
import { ManageClubsScreen } from './ManageClubsScreen'

type ImportStage =
  | { step: 'idle' }
  | { step: 'error'; errors: string[] }
  | { step: 'preview'; data: GolfPracticeExport; preview: ImportPreview }
  | { step: 'done'; imported: Record<string, number> }

export function SettingsSection() {
  const [showClubs, setShowClubs] = useState(false)
  const preferences = useLiveQuery(() => getPreferences(db), [])
  const [importStage, setImportStage] = useState<ImportStage>({ step: 'idle' })
  const [policy, setPolicy] = useState<ImportConflictPolicy>('skip')
  const fileInputRef = useRef<HTMLInputElement>(null)

  if (showClubs) {
    return <ManageClubsScreen onBack={() => setShowClubs(false)} />
  }

  async function handleExport() {
    const data = await exportAllData(db)
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `golfpractice-export-${data.exportedAt.slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  async function handleFileSelected(file: File) {
    const text = await file.text()
    let raw: unknown
    try {
      raw = JSON.parse(text)
    } catch {
      setImportStage({ step: 'error', errors: ['File is not valid JSON.'] })
      return
    }
    const validation = validateExportFile(raw)
    if (!validation.valid) {
      setImportStage({ step: 'error', errors: validation.errors })
      return
    }
    const existing = {
      clubs: await db.clubs.toArray(),
      drills: await db.drills.toArray(),
      sessions: await db.practiceSessions.toArray(),
      preferences: await getPreferences(db),
      notes: await db.notes.toArray(),
    }
    const preview = buildImportPreview(existing, validation.data)
    setImportStage({ step: 'preview', data: validation.data, preview })
  }

  async function handleConfirmImport() {
    if (importStage.step !== 'preview') return
    const existing = {
      clubs: await db.clubs.toArray(),
      drills: await db.drills.toArray(),
      sessions: await db.practiceSessions.toArray(),
      preferences: await getPreferences(db),
      notes: await db.notes.toArray(),
    }
    const plan = resolveImportWrites(existing, importStage.data, policy)
    if (!plan.ok) {
      setImportStage({ step: 'error', errors: plan.errors })
      return
    }
    const result = await importData(db, plan)
    setImportStage({ step: 'done', imported: result.imported })
  }

  const totalConflicts =
    importStage.step === 'preview'
      ? importStage.preview.perTable.clubs.conflict +
        importStage.preview.perTable.drills.conflict +
        importStage.preview.perTable.practiceSessions.conflict +
        importStage.preview.perTable.notes.conflict
      : 0

  return (
    <div>
      <h1 className="section-title">{strings.settings.title}</h1>

      <h2 className="section-title">{strings.settings.clubs}</h2>
      <button type="button" className="button" onClick={() => setShowClubs(true)}>
        {strings.settings.manageClubs}
      </button>

      <h2 className="section-title">{strings.settings.preferences}</h2>
      <div className="field">
        <label className="field__label" htmlFor="distance-unit">
          {strings.settings.distanceUnit}
        </label>
        <select
          id="distance-unit"
          className="field__select"
          value={preferences?.defaultDistanceUnit ?? 'metres'}
          onChange={(e) =>
            updatePreferences(db, { defaultDistanceUnit: e.target.value as 'metres' | 'feet' })
          }
        >
          <option value="metres">{strings.settings.metres}</option>
          <option value="feet">{strings.settings.feet}</option>
        </select>
      </div>
      <div className="field">
        <label className="field__label" htmlFor="proximity-unit">
          {strings.settings.proximityUnit}
        </label>
        <select
          id="proximity-unit"
          className="field__select"
          value={preferences?.defaultProximityUnit ?? 'metres'}
          onChange={(e) =>
            updatePreferences(db, { defaultProximityUnit: e.target.value as 'metres' | 'feet' })
          }
        >
          <option value="metres">{strings.settings.metres}</option>
          <option value="feet">{strings.settings.feet}</option>
        </select>
      </div>

      <h2 className="section-title">{strings.settings.dataManagement}</h2>
      <div className="button-row">
        <button type="button" className="button" onClick={handleExport}>
          {strings.settings.exportData}
        </button>
        <button type="button" className="button" onClick={() => fileInputRef.current?.click()}>
          {strings.settings.importData}
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json"
          style={{ display: 'none' }}
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) void handleFileSelected(file)
            e.target.value = ''
          }}
        />
      </div>

      {importStage.step === 'error' && (
        <div className="card">
          {importStage.errors.map((err, i) => (
            <p key={i} className="row-list__meta">
              {err}
            </p>
          ))}
        </div>
      )}

      {importStage.step === 'preview' && (
        <div className="card">
          <p className="row-list__title">{strings.settings.importPreviewTitle}</p>
          <p className="row-list__meta">
            Clubs: {importStage.preview.perTable.clubs.new} new /{' '}
            {importStage.preview.perTable.clubs.exactMatch} match /{' '}
            {importStage.preview.perTable.clubs.conflict} conflict
          </p>
          <p className="row-list__meta">
            Drills: {importStage.preview.perTable.drills.new} new /{' '}
            {importStage.preview.perTable.drills.exactMatch} match /{' '}
            {importStage.preview.perTable.drills.conflict} conflict
          </p>
          <p className="row-list__meta">
            Sessions: {importStage.preview.perTable.practiceSessions.new} new /{' '}
            {importStage.preview.perTable.practiceSessions.exactMatch} match /{' '}
            {importStage.preview.perTable.practiceSessions.conflict} conflict
          </p>
          <p className="row-list__meta">
            Notes: {importStage.preview.perTable.notes.new} new /{' '}
            {importStage.preview.perTable.notes.exactMatch} match /{' '}
            {importStage.preview.perTable.notes.conflict} conflict
          </p>

          {totalConflicts > 0 && (
            <div className="field">
              <label className="field__label" htmlFor="conflict-policy">
                {strings.settings.conflictPolicy}
              </label>
              <select
                id="conflict-policy"
                className="field__select"
                value={policy}
                onChange={(e) => setPolicy(e.target.value as ImportConflictPolicy)}
              >
                <option value="skip">{strings.settings.policySkip}</option>
                <option value="copyAsNew">{strings.settings.policyCopyAsNew}</option>
                <option value="replace">{strings.settings.policyReplace}</option>
              </select>
            </div>
          )}

          <div className="button-row">
            <button type="button" className="button button--primary" onClick={handleConfirmImport}>
              {strings.settings.importConfirm}
            </button>
            <button
              type="button"
              className="button"
              onClick={() => setImportStage({ step: 'idle' })}
            >
              {strings.settings.importCancel}
            </button>
          </div>
        </div>
      )}

      {importStage.step === 'done' && (
        <div className="card">
          <p>{strings.settings.importSuccess}</p>
          <p className="row-list__meta">
            {Object.entries(importStage.imported)
              .map(([k, v]) => `${k}: ${v}`)
              .join(' · ')}
          </p>
        </div>
      )}
    </div>
  )
}
