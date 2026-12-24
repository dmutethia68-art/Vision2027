import { useEffect, useState, type FormEvent } from 'react'
import { Archive, BookOpen, CalendarDays, Pencil, Plus, RotateCcw, Search } from 'lucide-react'
import { formatDay } from './monthlyPlannerData'
import {
  draftKey, hasReflection, isJournalEntry, journalKey, loadJournal, moods, newReflection,
  prepareReflection, reflectionTypes, type JournalEntry, type Mood, type ReflectionType,
} from './journalData'

const panel = 'rounded-2xl border border-navy/10 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-white/5 sm:p-6'
const heading = 'font-heading text-2xl font-bold text-navy dark:text-white'
const field = 'mt-1 w-full rounded-lg border border-navy/15 bg-ivory px-3 py-2 text-navy dark:border-white/15 dark:bg-navy dark:text-white'
const primary = 'inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-emerald px-4 py-2 text-sm font-medium text-white'
const secondary = 'inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-navy/15 px-3 py-2 text-sm font-medium text-navy hover:border-gold dark:border-white/20 dark:text-white'
const muted = 'text-sm text-muted dark:text-white/60'
const label = 'text-sm font-medium text-navy dark:text-white'
const prompts = [
  ['wins', 'Wins', 'What went well? What are you proud of?'],
  ['lessons', 'Lessons', 'What did you learn or find challenging?'],
  ['gratitude', 'Gratitude', 'What are you grateful for?'],
  ['nextSteps', 'Next steps', 'What will you focus on next?'],
  ['notes', 'Other reflections', 'Anything else you want to remember?'],
] as const
type PromptKey = typeof prompts[number][0]

function loadDraft(): { draft: JournalEntry | null; error: string } {
  try {
    const raw = localStorage.getItem(draftKey)
    if (!raw) return { draft: null, error: '' }
    const parsed: unknown = JSON.parse(raw)
    if (!isJournalEntry(parsed)) throw new Error('Invalid draft')
    return { draft: parsed, error: '' }
  } catch {
    return { draft: null, error: 'The saved draft could not be read. Existing draft data has been left unchanged.' }
  }
}

function ReflectionForm({ draft, setDraft, onSave, onCancel }: {
  draft: JournalEntry; setDraft: (entry: JournalEntry) => void; onSave: () => void; onCancel: () => void
}) {
  const [error, setError] = useState('')
  const [confirmCancel, setConfirmCancel] = useState(false)
  const update = (patch: Partial<JournalEntry>) => setDraft({ ...draft, ...patch })
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!draft.date || !hasReflection(draft)) {
      setError('Choose a date and write at least one reflection before saving.')
      return
    }
    setError('')
    onSave()
  }
  return <form onSubmit={submit} className={panel + ' space-y-4'}>
    <h2 className={heading}>Write a reflection</h2>
    <div className="grid gap-4 sm:grid-cols-2">
      <label className={label}>Date
        <input type="date" required value={draft.date} onChange={(e) => update({ date: e.target.value })} className={field} />
      </label>
      <label className={label}>Reflection type
        <select value={draft.type} onChange={(e) => update({ type: e.target.value as ReflectionType })} className={field}>
          {reflectionTypes.map((type) => <option key={type}>{type}</option>)}
        </select>
      </label>
      <label className={label}>Title (optional)
        <input maxLength={120} value={draft.title} onChange={(e) => update({ title: e.target.value })} className={field} />
      </label>
      <label className={label}>Mood (optional)
        <select value={draft.mood} onChange={(e) => update({ mood: e.target.value as Mood })} className={field}>
          <option value="">Choose a mood</option>
          {moods.map((mood) => <option key={mood}>{mood}</option>)}
        </select>
      </label>
    </div>
    {prompts.map(([key, name, prompt]) => <label key={key} className={label + ' block'}>{name}
      <span className="mt-1 block text-xs font-normal text-muted dark:text-white/60">{prompt}</span>
      <textarea rows={3} maxLength={10000} value={draft[key]} onChange={(e) => update({ [key]: e.target.value as JournalEntry[PromptKey] })} className={field} />
    </label>)}
    {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
    <div className="flex flex-wrap gap-2">
      <button className={primary}>Save reflection</button>
      {confirmCancel ? <>
        <button type="button" onClick={onCancel} className="cursor-pointer text-sm font-medium text-red-500">Discard draft</button>
        <button type="button" onClick={() => setConfirmCancel(false)} className={secondary}>Keep writing</button>
      </> : <button type="button" onClick={() => setConfirmCancel(true)} className={secondary}>Cancel</button>}
    </div>
  </form>
}

export default function ReflectionJournal() {
  const [initial] = useState(loadJournal)
  const [entries, setEntries] = useState(initial.entries)
  const [initialDraft] = useState(loadDraft)
  const [draft, setDraft] = useState<JournalEntry | null>(initialDraft.draft)
  const [storageError, setStorageError] = useState('')
  const [query, setQuery] = useState('')
  const [type, setType] = useState('All types')
  const [month, setMonth] = useState('All months')
  const [archived, setArchived] = useState(false)
  const [expanded, setExpanded] = useState<string | null>(null)

  useEffect(() => {
    if (initialDraft.error) return
    try {
      if (draft) localStorage.setItem(draftKey, JSON.stringify(draft))
      else localStorage.removeItem(draftKey)
    } catch { setStorageError('The draft could not be saved in this browser. Keep a copy before leaving.') }
  }, [draft, initialDraft.error])

  const persist = (next: JournalEntry[]) => {
    if (initial.error) return false
    try {
      localStorage.setItem(journalKey, JSON.stringify(next))
      setEntries(next)
      setStorageError('')
      return true
    } catch {
      setStorageError('The journal could not be saved. Check browser storage and try again.')
      return false
    }
  }
  const start = (entry: JournalEntry) => {
    setDraft(entry)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const save = () => {
    if (!draft || !hasReflection(draft)) return
    const entry = prepareReflection(draft)
    const next = entries.some((e) => e.id === entry.id)
      ? entries.map((e) => e.id === entry.id ? entry : e) : [entry, ...entries]
    if (persist(next)) {
      setDraft(null); setArchived(false); setType('All types'); setMonth('All months'); setQuery(''); setExpanded(entry.id)
    }
  }
  const archive = (entry: JournalEntry) => {
    const next = entries.map((e) => e.id === entry.id ? { ...e, archivedAt: e.archivedAt ? null : new Date().toISOString() } : e)
    if (persist(next)) setExpanded(null)
  }
  const active = entries.filter((e) => !e.archivedAt)
  const months = [...new Set(entries.filter((e) => Boolean(e.archivedAt) === archived).map((e) => e.date.slice(0, 7)))].sort().reverse()
  const search = query.trim().toLowerCase()
  const shown = entries.filter((e) => Boolean(e.archivedAt) === archived &&
    (type === 'All types' || e.type === type) && (month === 'All months' || e.date.startsWith(month)) &&
    (!search || [e.title, e.date, e.type, e.mood, ...prompts.map(([key]) => e[key])].join(' ').toLowerCase().includes(search))
  ).sort((a, b) => b.date.localeCompare(a.date) || b.updatedAt.localeCompare(a.updatedAt))

  return <div className="space-y-6">
    <header className="rounded-3xl bg-navy p-6 text-white sm:p-9">
      <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold">Personal growth</p>
      <h1 className="mt-2 font-heading text-4xl font-bold sm:text-5xl">Reflection Journal</h1>
      <p className="mt-2 text-sm text-white/75">Pause, reflect and carry your lessons into the next step.</p>
    </header>
    {(initial.error || initialDraft.error || storageError) && <p role="alert" className="rounded-lg bg-red-500/10 p-3 text-sm text-red-500">{initial.error || initialDraft.error || storageError}</p>}
    <section className={panel}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className={heading + ' flex items-center gap-2'}><BookOpen size={20} className="text-gold" /> Journal overview</h2>
        {!draft && <button disabled={Boolean(initial.error || initialDraft.error)} onClick={() => start(newReflection())} className={primary}><Plus size={16} /> New reflection</button>}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[[ 'Entries', active.length ], ...reflectionTypes.map((t) => [t, active.filter((e) => e.type === t).length])].map(([name, count]) =>
          <div key={name} className="rounded-xl bg-ivory p-3 dark:bg-white/5">
            <p className="font-heading text-2xl font-bold text-navy dark:text-white">{count}</p><p className={muted}>{name}</p>
          </div>)}
      </div>
    </section>
    {draft && <ReflectionForm key={draft.id} draft={draft} setDraft={setDraft} onSave={save} onCancel={() => setDraft(null)} />}
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className={heading}>Reflection history</h2>
        <div className="flex gap-2">
          <button onClick={() => { setArchived(false); setMonth('All months') }} aria-pressed={!archived} className={!archived ? primary : secondary}>Entries</button>
          <button onClick={() => { setArchived(true); setMonth('All months') }} aria-pressed={archived} className={archived ? primary : secondary}>Archived</button>
        </div>
      </div>
      <div className={panel + ' grid gap-3 sm:grid-cols-3'}>
        <label className={label}><span className="flex items-center gap-1"><Search size={15} /> Search</span>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search reflections" className={field} />
        </label>
        <label className={label}>Type
          <select value={type} onChange={(e) => setType(e.target.value)} className={field}>
            <option>All types</option>{reflectionTypes.map((t) => <option key={t}>{t}</option>)}
          </select>
        </label>
        <label className={label}>Month
          <select value={month} onChange={(e) => setMonth(e.target.value)} className={field}>
            <option>All months</option>{months.map((m) => <option key={m}>{m}</option>)}
          </select>
        </label>
      </div>
      {!shown.length && <p className={muted}>{query || type !== 'All types' || month !== 'All months' ? 'No reflections match these filters.' : archived ? 'No archived reflections.' : 'No reflections yet. Write your first entry when you are ready.'}</p>}
      {shown.map((entry) => <article key={entry.id} className={panel}>
        <p className={muted + ' flex flex-wrap items-center gap-2'}><CalendarDays size={15} /> {formatDay(entry.date)} · {entry.type}{entry.mood && ' · ' + entry.mood}</p>
        <h3 className="mt-2 break-words font-heading text-xl font-bold text-navy dark:text-white">{entry.title}</h3>
        <button onClick={() => setExpanded(expanded === entry.id ? null : entry.id)} aria-expanded={expanded === entry.id}
          className="mt-2 cursor-pointer text-sm font-medium text-emerald hover:underline dark:text-gold">{expanded === entry.id ? 'Hide reflection' : 'Read reflection'}</button>
        {expanded === entry.id && <div className="mt-4 space-y-3">
          {prompts.map(([key, name]) => entry[key] && <div key={key}>
            <h4 className={label}>{name}</h4><p className="whitespace-pre-wrap break-words text-sm text-muted dark:text-white/70">{entry[key]}</p>
          </div>)}
          <div className="flex flex-wrap gap-2 pt-2">
            {!archived && <button disabled={Boolean(draft || initialDraft.error)} onClick={() => start({ ...entry })} className={secondary + ' disabled:opacity-40'}><Pencil size={15} /> Edit</button>}
            <button disabled={draft?.id === entry.id || Boolean(initial.error)} onClick={() => archive(entry)} className={secondary + ' disabled:opacity-40'}>{archived ? <RotateCcw size={15} /> : <Archive size={15} />}{archived ? 'Restore' : 'Archive'}</button>
          </div>
        </div>}
      </article>)}
    </section>
    <p className="text-xs text-muted dark:text-white/60">Entries and drafts are stored in this browser on this device.</p>
  </div>
}
