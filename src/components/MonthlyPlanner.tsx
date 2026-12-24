import { useEffect, useState, type FormEvent } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight, Flag, Pencil, Plus, Trash2 } from 'lucide-react'
import type { Goal } from './goals'
import PlannerChecklist from './PlannerChecklist'
import { useLocalToday } from './useLocalToday'
import {
  calendarDays, dateKey, emptyMonth, formatDay, initialMonth, loadMonthlyPlans,
  monthDate, monthKey, planId, saveMonthlyPlans, shiftMonth,
  type CalendarEntry, type MonthPlan,
} from './monthlyPlannerData'

const field = 'mt-1 w-full rounded-lg border border-navy/15 bg-ivory px-3 py-2 text-navy dark:border-white/15 dark:bg-navy dark:text-white'
const primary = 'inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-emerald px-4 py-2 text-sm font-medium text-white'
const secondary = 'inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-navy/15 px-3 py-2 text-sm font-medium text-navy hover:border-gold dark:border-white/20 dark:text-white'
const panel = 'rounded-2xl border border-navy/10 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-white/5 sm:p-6'
const heading = 'font-heading text-2xl font-bold text-navy dark:text-white'
const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function EntryForm({ entry, date, first, last, onSave, onCancel }: {
  entry: CalendarEntry | null
  date: string
  first: string
  last: string
  onSave: (entry: CalendarEntry) => void
  onCancel: () => void
}) {
  const [draft, setDraft] = useState<CalendarEntry>(() => entry ?? {
    id: planId(), title: '', date, time: '', kind: 'Event', notes: '',
  })
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (draft.title.trim() && draft.date >= first && draft.date <= last) {
      onSave({ ...draft, title: draft.title.trim(), notes: draft.notes.trim() })
    }
  }
  return (
    <form onSubmit={submit} className="space-y-3 rounded-xl border border-gold/40 bg-ivory p-4 dark:bg-white/5">
      <h3 className="font-semibold text-navy dark:text-white">{entry ? 'Edit entry' : 'New calendar entry'}</h3>
      <label className="block text-sm text-navy dark:text-white">Title
        <input autoFocus required maxLength={100} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} className={field} />
      </label>
      <label className="block text-sm text-navy dark:text-white">Type
        <select value={draft.kind} onChange={(e) => setDraft({ ...draft, kind: e.target.value as CalendarEntry['kind'] })} className={field}>
          <option>Event</option><option>Deadline</option>
        </select>
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm text-navy dark:text-white">Date
          <input type="date" required min={first} max={last} value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} className={field} />
        </label>
        <label className="text-sm text-navy dark:text-white">Time (optional)
          <input type="time" value={draft.time} onChange={(e) => setDraft({ ...draft, time: e.target.value })} className={field} />
        </label>
      </div>
      <label className="block text-sm text-navy dark:text-white">Notes
        <textarea rows={2} maxLength={500} value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} className={field} />
      </label>
      <div className="flex flex-wrap gap-2">
        <button className={primary}>Save entry</button>
        <button type="button" onClick={onCancel} className={secondary}>Cancel</button>
      </div>
    </form>
  )
}

export default function MonthlyPlanner({ goals, onOpenGoals, initialDate, onOpenDay }: { goals: Goal[]; onOpenGoals: () => void; initialDate?: string | null; onOpenDay: (date: string) => void }) {
  const [plans, setPlans] = useState(loadMonthlyPlans)
  const [month, setMonth] = useState(() => initialDate?.slice(0, 7) ?? initialMonth())
  const [selected, setSelected] = useState(() => {
    if (initialDate) return initialDate
    const now = new Date()
    return monthKey(now) === initialMonth() ? dateKey(now) : initialMonth() + '-01'
  })
  const [editing, setEditing] = useState<CalendarEntry | 'new' | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [storageError, setStorageError] = useState('')
  const plan = plans[month] ?? emptyMonth()
  const date = monthDate(month)
  const last = dateKey(new Date(date.getFullYear(), date.getMonth() + 1, 0, 12))
  const first = month + '-01'
  const cells = calendarDays(month)
  const today = dateKey(useLocalToday())
  const monthlyGoals = goals.filter((g) => g.deadline.startsWith(month))
  const entries = [...plan.entries].sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time))
  const dayEntries = entries.filter((e) => e.date === selected)

  useEffect(() => {
    try { saveMonthlyPlans(plans); setStorageError('') }
    catch { setStorageError('Changes could not be saved in this browser. Check available storage before closing the page.') }
  }, [plans])

  const update = (changes: Partial<MonthPlan>) =>
    setPlans((p) => ({ ...p, [month]: { ...(p[month] ?? emptyMonth()), ...changes } }))

  const changeMonth = (next: string) => {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(next)) return
    setMonth(next)
    setSelected(monthKey(new Date()) === next ? today : next + '-01')
    setEditing(null)
    setDeleting(null)
  }
  const saveEntry = (entry: CalendarEntry) => {
    update({ entries: plan.entries.some((e) => e.id === entry.id)
      ? plan.entries.map((e) => e.id === entry.id ? entry : e) : [...plan.entries, entry] })
    setSelected(entry.date)
    setEditing(null)
  }
  const removeEntry = (id: string) => {
    if (deleting !== id) { setDeleting(id); return }
    update({ entries: plan.entries.filter((e) => e.id !== id) })
    setDeleting(null)
    if (typeof editing === 'object' && editing?.id === id) setEditing(null)
  }
  const editEntry = (entry: CalendarEntry) => {
    setSelected(entry.date)
    setEditing(entry)
    setDeleting(null)
  }

  return (
    <div className="space-y-6">
      <header className="rounded-3xl bg-navy p-6 text-white sm:p-9">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold">Planning</p>
        <h1 className="mt-2 font-heading text-4xl font-bold sm:text-5xl">Monthly Planner</h1>
        <p className="mt-2 text-sm text-white/75">Plan your month, track priorities and reflect on your progress.</p>
      </header>
      {storageError && <p role="alert" className="rounded-lg bg-red-500/10 p-3 text-sm text-red-500">{storageError}</p>}
      <div className={panel + ' flex flex-wrap items-center justify-between gap-3'}>
        <div className="flex items-center gap-2">
          <button onClick={() => changeMonth(shiftMonth(month, -1))} aria-label="Previous month" className={secondary}><ChevronLeft size={17} /></button>
          <h2 className="font-heading text-2xl font-bold text-navy dark:text-white">{date.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</h2>
          <button onClick={() => changeMonth(shiftMonth(month, 1))} aria-label="Next month" className={secondary}><ChevronRight size={17} /></button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input type="month" aria-label="Choose month" value={month} onChange={(e) => changeMonth(e.target.value)}
            className="rounded-lg border border-navy/15 bg-ivory px-3 py-2 text-sm text-navy dark:border-white/15 dark:bg-navy dark:text-white" />
          <button onClick={() => changeMonth(monthKey(new Date()))} className={secondary}>This month</button>
        </div>
      </div>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(280px,1fr)]">
        <section className={panel}>
          <h2 className={heading + ' mb-4'}>Calendar</h2>
          <div className="grid grid-cols-7 gap-1 sm:gap-2">
            {weekdays.map((day) => <div key={day} className="pb-1 text-center text-xs font-medium text-muted dark:text-white/60">{day}</div>)}
            {cells.map((cell) => {
              const dayEntries = entries.filter((e) => e.date === cell.date)
              return (
                <button key={cell.date} disabled={!cell.inMonth} onClick={() => { setSelected(cell.date); setEditing(null); setDeleting(null) }}
                  aria-label={formatDay(cell.date) + (dayEntries.length ? ', ' + dayEntries.length + ' entries' : '')}
                  aria-pressed={selected === cell.date}
                  className={'min-h-12 min-w-0 rounded-lg border p-1 text-left text-sm sm:min-h-20 sm:p-2 ' + (!cell.inMonth
                    ? 'border-transparent text-muted/40'
                    : selected === cell.date ? 'border-emerald bg-emerald/10 text-navy dark:text-white'
                      : 'cursor-pointer border-navy/10 text-navy hover:border-gold dark:border-white/10 dark:text-white')}>
                  <span className={cell.date === today ? 'font-bold text-emerald' : ''}>{cell.day}</span>
                  {dayEntries.length > 0 && (
                    <span className="mt-1 block truncate text-[10px] text-emerald sm:text-xs">{dayEntries.length} {dayEntries.length === 1 ? 'entry' : 'entries'}</span>
                  )}
                </button>
              )
            })}
          </div>
          <p className="mt-3 text-xs text-muted dark:text-white/60">Select a day to view or add an entry.</p>
        </section>
        <section className={panel + ' space-y-3'}>
          <h2 className={heading}>Selected day</h2>
          <button onClick={() => onOpenDay(selected)} className={secondary}>Open daily planner</button>
          <p className="text-sm text-muted dark:text-white/70">{formatDay(selected)}</p>
          {dayEntries.length === 0 && <p className="text-sm text-muted dark:text-white/60">No events or deadlines for this day.</p>}
          {dayEntries.map((entry) => (
            <div key={entry.id} className="rounded-xl bg-ivory p-3 dark:bg-white/5">
              <p className="break-words font-medium text-navy dark:text-white">{entry.title}</p>
              <p className="text-xs text-muted dark:text-white/60">{entry.kind}{entry.time ? ' · ' + entry.time : ''}</p>
              {entry.notes && <p className="mt-1 whitespace-pre-wrap break-words text-sm text-muted dark:text-white/70">{entry.notes}</p>}
              <div className="mt-2 flex gap-2">
                <button onClick={() => editEntry(entry)} className={secondary}><Pencil size={14} /> Edit</button>
                <button onClick={() => removeEntry(entry.id)} className={secondary}><Trash2 size={14} /> {deleting === entry.id ? 'Confirm' : 'Remove'}</button>
              </div>
            </div>
          ))}
          {!editing && <button onClick={() => setEditing('new')} className={primary}><Plus size={16} /> Add event or deadline</button>}
          {editing && <EntryForm key={editing === 'new' ? 'new-' + selected : editing.id}
            entry={editing === 'new' ? null : editing} date={selected} first={first} last={last}
            onSave={saveEntry} onCancel={() => setEditing(null)} />}
        </section>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <PlannerChecklist key={'goals-' + month} title="Monthly goals" items={plan.goals} onChange={(items) => update({ goals: items })} />
        <PlannerChecklist key={'priorities-' + month} title="Monthly priorities" items={plan.priorities} onChange={(items) => update({ priorities: items })} />
      </div>
      <section className={panel}>
        <h2 className={heading + ' flex items-center gap-2'}><Flag size={20} className="text-gold" /> Annual goals due this month</h2>
        {monthlyGoals.length ? (
          <ul className="mt-3 space-y-2">
            {monthlyGoals.map((goal) => <li key={goal.id} className="rounded-xl bg-ivory p-3 text-sm text-navy dark:bg-white/5 dark:text-white">
              {goal.title} · {goal.done ? 'Completed' : goal.progress + '%'}
            </li>)}
          </ul>
        ) : <p className="mt-2 text-sm text-muted dark:text-white/60">No annual goals have a deadline in this month.</p>}
        <button onClick={onOpenGoals} className={secondary + ' mt-3'}>View all goals</button>
      </section>
      <section className={panel}>
        <h2 className={heading + ' flex items-center gap-2'}><CalendarDays size={20} className="text-gold" /> Month at a glance</h2>
        {entries.length ? (
          <ul className="mt-3 space-y-2">
            {entries.map((entry) => <li key={entry.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-ivory p-3 text-sm text-navy dark:bg-white/5 dark:text-white">
              <span className="min-w-0 break-words">{entry.date.slice(8)} · {entry.title} · {entry.kind}{entry.time ? ' · ' + entry.time : ''}</span>
              <button onClick={() => { editEntry(entry); window.scrollTo({ top: 0, behavior: 'smooth' }) }} className={secondary}>Edit</button>
            </li>)}
          </ul>
        ) : <p className="mt-2 text-sm text-muted dark:text-white/60">No events or deadlines added this month.</p>}
      </section>
      <section className={panel}>
        <h2 className={heading}>Monthly reflection</h2>
        <p className="mt-1 text-sm text-muted dark:text-white/60">What went well? What did you learn? What will you carry into next month?</p>
        <textarea aria-label="Monthly reflection" rows={5} maxLength={10000} value={plan.reflection}
          onChange={(e) => update({ reflection: e.target.value })} placeholder="Write your reflection here…" className={field + ' mt-3'} />
        <p role="status" className="mt-1 text-xs text-muted dark:text-white/60">{storageError ? 'Not saved' : 'Changes save automatically in this browser'}</p>
      </section>
    </div>
  )
}