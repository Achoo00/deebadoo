import { useRef, useState } from 'react'
import { downloadGroceryExport, parseGroceryImport } from '../io'
import { useGroceryStore } from '../store'

export default function GrocerySettings() {
  const data = useGroceryStore((state) => state.data)
  const updateSettings = useGroceryStore((state) => state.updateSettings)
  const importReplace = useGroceryStore((state) => state.importReplace)
  const markExported = useGroceryStore((state) => state.markExported)
  const reset = useGroceryStore((state) => state.reset)
  const fileRef = useRef<HTMLInputElement>(null)
  const [newLocation, setNewLocation] = useState('')
  const [importPreview, setImportPreview] = useState<ReturnType<typeof parseGroceryImport> | null>(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function onFile(file: File) {
    setError('')
    setSuccess('')
    setImportPreview(null)
    try {
      setImportPreview(parseGroceryImport(await file.text()))
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : 'Could not read that file.')
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  function confirmImport() {
    if (!importPreview) return
    if (!window.confirm('Replace all Grocery data on this device with this backup? This cannot be undone.')) return
    const saved = importReplace(importPreview.data)
    setImportPreview(null)
    if (fileRef.current) fileRef.current.value = ''
    setSuccess(saved ? 'Grocery data replaced from backup.' : '')
    setError(saved ? '' : 'The backup was validated, but the replacement could not be saved in this browser.')
  }

  function exportData() {
    setError('')
    try {
      const date = new Date()
      const at = date.toISOString()
      const snapshot = { ...data, settings: { ...data.settings, lastExportAt: at } }
      downloadGroceryExport(snapshot, date)
      const saved = markExported(at)
      setSuccess(saved
        ? 'Grocery backup downloaded.'
        : 'Grocery backup downloaded, but the last-export date could not be saved in this browser.')
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : 'Could not export grocery data.')
    }
  }

  function addLocation() {
    const value = newLocation.trim()
    if (!value) return
    if (value.length > 80) {
      setError('Storage locations must be 80 characters or fewer.')
      return
    }
    if (data.settings.locations.some((location) => location.toLocaleLowerCase() === value.toLocaleLowerCase())) {
      setError('That storage location already exists.')
      return
    }
    updateSettings({ locations: [...data.settings.locations, value] })
    setNewLocation('')
    setError('')
  }

  function removeLocation(location: string) {
    if (data.settings.locations.length <= 1) {
      setError('Keep at least one storage location.')
      return
    }
    if (data.items.some((item) => item.location === location)) {
      setError(`Move items stored in ${location} to another location before removing it.`)
      return
    }
    updateSettings({ locations: data.settings.locations.filter((entry) => entry !== location) })
    setError('')
  }

  return (
    <div className="grocery-page">
      <div className="grocery-page-heading"><div><p className="grocery-eyebrow">LOCAL DATA & DEFAULTS</p><h1>Settings & backup</h1></div></div>
      <section className="grocery-panel">
        <h2>Check-by reminders</h2>
        <p className="grocery-muted">A check-by date is a prompt to inspect the actual package, not an expiry date.</p>
        <label className="grocery-field grocery-setting-field"><span>Show “check soon” this many days before check-by</span><input type="number" min="0" max="365" value={data.settings.soonWindowDays} onChange={(event) => {
          const days = Number(event.target.value)
          if (Number.isInteger(days) && days >= 0 && days <= 365) updateSettings({ soonWindowDays: days })
        }} /></label>
      </section>
      <section className="grocery-panel">
        <h2>Storage locations</h2>
        <div className="grocery-location-list">{data.settings.locations.map((location) => <div key={location}><span>{location}</span><button className="grocery-text-button danger-text" onClick={() => removeLocation(location)}>Remove</button></div>)}</div>
        <div className="grocery-add-row">
          <label className="grocery-field"><span>Add location</span><input value={newLocation} onChange={(event) => setNewLocation(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); addLocation() } }} /></label>
          <button className="grocery-button secondary" onClick={addLocation}>Add location</button>
        </div>
      </section>
      <section className="grocery-panel">
        <h2>Your Grocery data</h2>
        <p>Grocery data stays in local storage in this browser on this device. It does not sync to Deebadoo, other browsers, or other devices. The receipt text and grocery records do not leave this device. Export is the only backup and transfer path. Clearing browser data can remove this dataset.</p>
        <p className="grocery-muted">Last export: {data.settings.lastExportAt ? new Date(data.settings.lastExportAt).toLocaleString() : 'Not exported yet'}</p>
        <button className="grocery-button" onClick={exportData}>Export all Grocery data (.json)</button>
      </section>
      <section className="grocery-panel">
        <h2>Import backup</h2>
        <p className="grocery-muted">Replace only. The file is validated completely before existing data is changed; imports never merge.</p>
        <input ref={fileRef} type="file" accept="application/json,.json" onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) void onFile(file)
        }} />
        {importPreview && <div className="grocery-import-preview">
          <h3>Backup preview</h3>
          <p>{importPreview.data.items.length} items · {importPreview.data.lots.length} lots · {importPreview.data.receipts.length} receipts · {importPreview.data.aliases.length} aliases</p>
          <button className="grocery-button danger" onClick={confirmImport}>Replace Grocery data</button>
          <button className="grocery-button secondary" onClick={() => { setImportPreview(null); if (fileRef.current) fileRef.current.value = '' }}>Cancel</button>
        </div>}
      </section>
      <section className="grocery-panel">
        <h2>Reset Grocery</h2>
        <p>Deletes only Grocery data in this browser; Deebadoo habits, progress, and collection are unaffected. Export a backup first if you may want this data later.</p>
        <button className="grocery-button danger" onClick={() => {
          if (!window.confirm('Delete all Grocery items, receipts, aliases, inventory, and list data from this browser? This cannot be undone.')) return
          try {
            const saved = reset()
            setSuccess(saved ? 'Grocery data was reset.' : '')
            setError(saved ? '' : 'Grocery data was cleared, but the new empty dataset could not be saved.')
          } catch (issue) {
            setError(issue instanceof Error ? issue.message : 'Could not reset Grocery data.')
          }
        }}>Reset all Grocery data</button>
      </section>
      {error && <p className="grocery-error" role="alert">{error}</p>}
      {success && <p className="grocery-success" role="status">{success}</p>}
    </div>
  )
}
