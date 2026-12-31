import { useRef, useState } from 'react'
import { useStore } from '../lib/store'
import { downloadExport, parseImport, type ImportPreview } from '../lib/io'
import { SECRET_RARE_PITY_PACKS, walletBalance } from '../lib/cards'

export default function ImportExportTab() {
  const data = useStore((s) => s.data)
  const importReplace = useStore((s) => s.importReplace)
  const importMerge = useStore((s) => s.importMerge)
  const updateSettings = useStore((s) => s.updateSettings)
  const fileRef = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState<ImportPreview | null>(null)
  const [mode, setMode] = useState<'merge' | 'replace'>('merge')
  const [error, setError] = useState('')
  const [done, setDone] = useState('')

  async function onFile(file: File) {
    setError(''); setDone(''); setPreview(null)
    try {
      const text = await file.text()
      setPreview(parseImport(text, data))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not read that file.')
    }
  }

  function confirmImport() {
    if (!preview) return
    if (mode === 'replace') {
      if (!window.confirm('Replace mode replaces ALL application data — habits, completions, categories, tags, card wallet/collection/banner guarantee progress, and settings if present. Anything not in the file is gone. Continue?')) return
      importReplace(preview.payload)
    } else {
      importMerge(preview.payload)
    }
    setDone(`Import complete (${mode}).`)
    setPreview(null)
    if (fileRef.current) fileRef.current.value = ''
  }

  return (
    <div>
      <section className="panel">
        <h2>Export</h2>
        <p className="muted">
          Downloads a JSON backup: {data.habits.length} habits,{' '}
          {Object.values(data.completions).reduce((s, a) => s + a.length, 0)} completions,{' '}
          {walletBalance(data.cardGame.transactions)} Duel Points, and {data.cardGame.openedPacks.length} opened packs. Banner guarantee progress is included in format version 3.0.
          Keep this file somewhere safe — it is the only way to move data between devices while the app is local-only.
        </p>
        <button className="btn" onClick={() => {
          const name = downloadExport(data)
          updateSettings({ lastExportFilename: name })
          try { localStorage.setItem('deebadoo:last-backup-at', new Date().toISOString()) } catch { /* storage unavailable */ }
        }}>Export data (.json)</button>
        {data.settings.lastExportFilename && (
          <p className="muted small">Last export: {data.settings.lastExportFilename}</p>
        )}
      </section>

      <section className="panel">
        <h2>Import</h2>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) void onFile(f) }}
        />
        <p className="muted small">Limits: 10 MB, 500 habits, 100,000 completions. Validation is all-or-nothing — a malformed file imports nothing. Legacy v1 files are migrated automatically.</p>
        {error && <p className="error">{error}</p>}
        {done && <p className="ok">{done}</p>}

        {preview && (
          <div style={{ marginTop: 14 }}>
            <h3>Preview — nothing has been imported yet</h3>
            {preview.migratedLegacy && <p className="banner">This is a legacy (v1) file. It was migrated: each habit name became a habit with default configuration.</p>}
            <ul className="small">
              <li>{preview.counts.habits} habits</li>
              <li>{preview.counts.categories} categories</li>
              <li>{preview.counts.tags} tags</li>
              <li>{preview.counts.completions} completions</li>
              <li>{preview.counts.duelPoints} Duel Points (net imported balance)</li>
              <li>{preview.counts.openedPacks} opened packs · {preview.counts.cardCopies} card copies</li>
              {Object.entries(preview.payload.cardGame?.pityByBanner ?? {}).map(([bannerId, misses]) => (
                <li key={bannerId}>{bannerId}: {misses}/{SECRET_RARE_PITY_PACKS} packs without a Secret Rare</li>
              ))}
            </ul>
            {preview.conflicts.length > 0 && (
              <>
                <h3>Conflicts</h3>
                <ul className="small">{preview.conflicts.map((c, i) => <li key={i}>{c}</li>)}</ul>
              </>
            )}
            {preview.rejected.length > 0 && (
              <>
                <h3>Rejected items</h3>
                <ul className="small">{preview.rejected.map((c, i) => <li key={i}>{c}</li>)}</ul>
              </>
            )}
            <div className="row" role="radiogroup" aria-label="Import mode">
              <label><input type="radio" name="mode" checked={mode === 'merge'} onChange={() => setMode('merge')} /> Merge — keep existing data, add imported content, completions are unioned</label>
              <label><input type="radio" name="mode" checked={mode === 'replace'} onChange={() => setMode('replace')} /> Replace — replace ALL application data with the file</label>
            </div>
            <div className="row" style={{ marginTop: 12 }}>
              <button className="btn" onClick={confirmImport}>Confirm {mode} import</button>
              <button className="btn secondary" onClick={() => setPreview(null)}>Cancel</button>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
