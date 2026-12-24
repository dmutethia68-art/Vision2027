import { useState, type ChangeEvent } from 'react'
import { Download, Moon, ShieldCheck, Sun, Upload } from 'lucide-react'
import { backupSummary, maxBackupBytes, validateBackup, type Backup } from './backupFormat'
import { createBackup, restoreBackup } from './backupStorage'

const panel = 'rounded-2xl border border-navy/10 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-white/5 sm:p-6'
const heading = 'font-heading text-2xl font-bold text-navy dark:text-white'
const muted = 'text-sm text-muted dark:text-white/60'
const primary = 'inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-emerald px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-40'
const secondary = 'inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-navy/15 px-3 py-2 text-sm font-medium text-navy hover:border-gold dark:border-white/20 dark:text-white disabled:cursor-not-allowed disabled:opacity-40'

export default function SettingsBackup({ dark, onToggleTheme, boardDirty, boardReady, onNavigate }: {
  dark: boolean; onToggleTheme: () => void; boardDirty: boolean; boardReady: boolean; onNavigate: (page: string) => void
}) {
  const [incoming, setIncoming] = useState<Backup | null>(null)
  const [filename, setFilename] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const blocked = busy || boardDirty || !boardReady

  const download = async () => {
    if (blocked) return
    setBusy(true); setError(''); setStatus('')
    try {
      const backup = await createBackup()
      const file = new Blob([JSON.stringify(backup)], { type: 'application/json' })
      if (file.size > maxBackupBytes) throw new Error('The backup exceeds the 150 MB restore limit. Reduce vision-board image sizes before exporting.')
      const url = URL.createObjectURL(file)
      const link = document.createElement('a')
      link.href = url
      link.download = 'vision-2027-backup-' + backup.exportedAt.slice(0, 10) + '.json'
      document.body.appendChild(link); link.click(); link.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      setStatus('Backup prepared for download. Keep the file somewhere private.')
    } catch (e) { setError(e instanceof Error ? e.message : 'The backup could not be created.') }
    finally { setBusy(false) }
  }

  const selectFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (!file) return
    setIncoming(null); setFilename(''); setConfirmed(false); setError(''); setStatus('')
    if (file.size > maxBackupBytes) { setError('Choose a backup smaller than 150 MB.'); return }
    setBusy(true)
    try {
      const parsed: unknown = JSON.parse(await file.text())
      const backup = validateBackup(parsed)
      setIncoming(backup); setFilename(file.name)
    } catch (e) {
      setError(e instanceof SyntaxError ? 'This file is not valid JSON.' : e instanceof Error ? e.message : 'The backup could not be read.')
    } finally { setBusy(false) }
  }

  const restore = async () => {
    if (!incoming || !confirmed || blocked) return
    setBusy(true); setError(''); setStatus('')
    try {
      await restoreBackup(incoming)
      window.location.reload()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Restore failed. Keep the backup file and check browser storage.')
      setBusy(false); setConfirmed(false)
    }
  }
  const summary = incoming ? backupSummary(incoming) : null

  return <div className="space-y-6">
    <header className="rounded-3xl bg-navy p-6 text-white sm:p-9">
      <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold">Workspace</p>
      <h1 className="mt-2 font-heading text-4xl font-bold sm:text-5xl">Settings &amp; Backup</h1>
      <p className="mt-2 text-sm text-white/75">Choose your appearance and keep a copy of your planner.</p>
    </header>
    <section className={panel + ' space-y-3'}>
      <h2 className={heading}>Appearance</h2>
      <p className={muted}>Choose the theme for this browser.</p>
      <div className="flex flex-wrap gap-2">
        <button aria-pressed={!dark} onClick={() => { if (dark) onToggleTheme() }} className={!dark ? primary : secondary}><Sun size={16} /> Light</button>
        <button aria-pressed={dark} onClick={() => { if (!dark) onToggleTheme() }} className={dark ? primary : secondary}><Moon size={16} /> Dark</button>
      </div>
    </section>
    {(boardDirty || !boardReady) && <div className={panel}>
      <p className={muted}>{boardDirty ? 'Save your vision board before exporting or restoring.' : 'Vision-board storage is not ready. Check the vision board page before continuing.'}</p>
      <button onClick={() => onNavigate('My Vision Board')} className={secondary + ' mt-3'}>Open vision board</button>
    </div>}
    <section className={panel + ' space-y-3'}>
      <h2 className={heading + ' flex items-center gap-2'}><Download size={21} className="text-gold" /> Export backup</h2>
      <p className={muted}>Download your saved goals, planners, habits, finances, journal, bucket list, quotes, preferences and vision-board images in one file.</p>
      <p className={muted}>The file is unencrypted and may contain private information. Store it somewhere safe.</p>
      <button onClick={download} disabled={blocked} className={primary}><Download size={16} /> Download backup</button>
    </section>
    <section className={panel + ' space-y-3'}>
      <h2 className={heading + ' flex items-center gap-2'}><Upload size={21} className="text-gold" /> Restore backup</h2>
      <p className={muted}>Choose a planner backup file to preview its contents. Restoring replaces this planner’s saved data in this browser.</p>
      <label className={secondary}>
        Choose backup file
        <input type="file" accept=".json,application/json" disabled={blocked} onChange={selectFile} className="sr-only" />
      </label>
      {incoming && summary && <div className="space-y-3 rounded-xl border border-gold/40 bg-ivory p-4 dark:bg-white/5">
        <h3 className="font-semibold text-navy dark:text-white">Restore preview</h3>
        <p className={muted + ' break-words'}>{filename} · Exported {new Date(incoming.exportedAt).toLocaleString()}</p>
        <ul className={muted + ' list-disc space-y-1 pl-5'}>
          <li>{summary.goals} goals and {summary.habits} active habits</li>
          <li>{summary.reflections} journal entries and {summary.bucket} bucket list items</li>
          <li>{summary.board} vision-board cards</li>
          <li>{summary.plannerPeriods} planner storage sections</li>
          <li>{summary.financial ? 'Financial records included' : 'No financial section'}</li>
        </ul>
        <p className={muted}>Download your current backup first if you want to keep it. Close other planner tabs before restoring.</p>
        <label className="flex items-start gap-2 text-sm text-navy dark:text-white">
          <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} className="mt-1 accent-emerald" />
          I understand this replaces the current planner data.
        </label>
        <div className="flex flex-wrap gap-2">
          <button disabled={!confirmed || blocked} onClick={restore} className={primary}>Restore and reload</button>
          <button disabled={busy} onClick={() => { setIncoming(null); setConfirmed(false); setFilename('') }} className={secondary}>Cancel</button>
        </div>
      </div>}
    </section>
    {error && <p role="alert" className="rounded-lg bg-red-500/10 p-3 text-sm text-red-500">{error}</p>}
    {status && <p role="status" className={muted}>{status}</p>}
    <p className={muted + ' flex items-start gap-2'}><ShieldCheck size={18} className="shrink-0 text-gold" /> Planner data stays in this browser until you choose to download a backup.</p>
  </div>
}
