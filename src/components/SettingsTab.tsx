import { useState } from 'react'
import { useStore } from '../lib/store'
import { COMMON_TIMEZONES } from '../lib/dates'
import { COMPLETION_REWARD, PACK_COST, SECRET_RARE_PITY_PACKS } from '../lib/cards'

export default function SettingsTab({ goImportExport }: { goImportExport: () => void }) {
  const data = useStore((s) => s.data)
  const updateSettings = useStore((s) => s.updateSettings)
  const reset = useStore((s) => s.reset)
  const [confirming, setConfirming] = useState(false)

  const tzOptions = [...new Set([data.settings.homeTimezone, ...COMMON_TIMEZONES])]
  let lastBackupAt: string | null = null
  try { lastBackupAt = localStorage.getItem('deebadoo:last-backup-at') } catch { /* storage unavailable */ }
  const lastBackupLabel = lastBackupAt && !Number.isNaN(Date.parse(lastBackupAt))
    ? `Last backup: ${new Date(lastBackupAt).toLocaleString()}`
    : 'No backup exported yet on this device'

  return (
    <div>
      <section className="panel">
        <h2>Settings</h2>
        <label className="field">
          <span>Home timezone — all dates, streaks, and “today” are computed in this timezone, wherever your device is</span>
          <select
            value={data.settings.homeTimezone}
            onChange={(e) => {
              if (window.confirm('Changing your home timezone re-derives “today” and all period logic immediately. Streaks and displays may shift. Continue?'))
                updateSettings({ homeTimezone: e.target.value })
            }}
          >
            {tzOptions.map((tz) => <option key={tz} value={tz}>{tz}</option>)}
          </select>
        </label>
        <label className="field">
          <span>
            <input
              type="checkbox"
              checked={data.settings.instantOpen ?? false}
              onChange={(e) => updateSettings({ instantOpen: e.target.checked })}
            />{' '}
            Instant-open summons
          </span>
        </label>
        <p className="muted small">Skip the summon ceremony and go straight to the recorded results. Results are saved before the reveal begins.</p>
        <label className="field">
          <span>
            <input
              type="checkbox"
              checked={data.settings.reduceMotion}
              onChange={(e) => updateSettings({ reduceMotion: e.target.checked })}
            />{' '}
            Reduce motion
          </span>
        </label>
        <p className="muted small">Theme: dark only. There is no light theme and no theme setting, by design.</p>
      </section>

      <section className="panel">
        <h2>Your data</h2>
        <p>
          Deebadoo stores everything <strong>locally in this browser, on this device</strong>. Clearing browser
          data destroys it, and it <strong>does not sync</strong> between your devices — each device has its own
          separate data. Use Export (Import / Export tab) to back up or move your data.
        </p>
        <p className="muted small">
          {lastBackupLabel}. Your save is tied to this browser at this web address — moving to a
          different domain or browser starts empty unless you export here and import there.
        </p>
        <div className="row">
          <button className="btn secondary" onClick={goImportExport}>Go to Import / Export</button>
        </div>
      </section>

      <section className="panel">
        <h2>Help</h2>
        <ul className="small">
          <li><b>Daily flow:</b> Checklist → tap the circle to complete a habit → watch XP in the header.</li>
          <li><b>Summons:</b> each new habit check-in earns {COMPLETION_REWARD} Duel Points; a five-card pack costs {PACK_COST}. Banner rates and the {SECRET_RARE_PITY_PACKS}-pack Secret Rare guarantee are shown before you summon.</li>
          <li><b>Rewards:</b> claim daily login and Battle Pass rewards, then check Summons for one-time achievement rewards.</li>
          <li><b>Collection:</b> pulls, duplicates, wallet history, crafting shards, and banner guarantee progress are saved locally. Keep one copy of each printing when dismantling extras. There are no real-money purchases.</li>
          <li><b>Missed some days?</b> Use the date navigation (or click a heatmap day) and record them — backfill is unlimited.</li>
          <li><b>Keyboard:</b> <span className="kbd">t</span> today · <span className="kbd">←</span>/<span className="kbd">→</span> change day in Checklist · <span className="kbd">n</span> new habit · <span className="kbd">?</span> this help (Settings)</li>
          <li><b>XP rules:</b> see “How XP works” at the bottom of the XP tab.</li>
          <li><b>Reminders:</b> Deebadoo sends none, by design.</li>
        </ul>
      </section>

      <section className="panel">
        <h2>Reset</h2>
        <p className="muted">Removes ALL Deebadoo data from this browser — habits, completions, categories, tags, wallet, collection, reward progress, and settings — and re-seeds the default categories. Export first if you might want it back.</p>
        {!confirming ? (
          <button className="btn danger" onClick={() => setConfirming(true)}>Reset everything…</button>
        ) : (
          <div className="row">
            <span>Are you sure?</span>
            <button className="btn danger" onClick={() => { reset(); setConfirming(false) }}>Yes, delete all Deebadoo data</button>
            <button className="btn secondary" onClick={() => setConfirming(false)}>Cancel</button>
          </div>
        )}
      </section>
    </div>
  )
}
