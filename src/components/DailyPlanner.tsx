import { useEffect, useState, type FormEvent } from 'react'
import { ChevronLeft, ChevronRight, Clock, Pencil, Plus, Trash2 } from 'lucide-react'
import { dateKey, formatDay, loadMonthlyPlans, type CalendarEntry } from './monthlyPlannerData'
import { weekDate } from './weeklyPlannerData'
import { useHabits } from './useHabits'
import { priorityLevels, useDailyPriorities, type DailyPriority } from './dailyPriorities'
import { loadDailyPlan, newScheduleBlock, saveDailyPlan, shiftDay, type DailyPlan, type ScheduleBlock } from './dailyPlannerData'
import PlannerChecklist from './PlannerChecklist'
import { useLocalToday } from './useLocalToday'

const panel = 'rounded-2xl border border-navy/10 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-white/5 sm:p-6'
const heading = 'font-heading text-2xl font-bold text-navy dark:text-white'
const field = 'mt-1 w-full rounded-lg border border-navy/15 bg-ivory px-3 py-2 text-navy dark:border-white/15 dark:bg-navy dark:text-white'
const primary = 'inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-emerald px-4 py-2 text-sm font-medium text-white'
const secondary = 'inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-navy/15 px-3 py-2 text-sm font-medium text-navy hover:border-gold dark:border-white/20 dark:text-white'

function DailyPriorities({ date }: { date: string }) {
  const [tasks, setTasks] = useDailyPriorities(date)
  const [title, setTitle] = useState('')
  const [level, setLevel] = useState<DailyPriority['priority']>('High')
  const [editing, setEditing] = useState<DailyPriority | null>(null)
  const [deleting, setDeleting] = useState<number | null>(null)
  const add = (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim() || tasks.length >= 3) return
    setTasks((previous) => [...previous, { id: Date.now(), title: title.trim(), priority: level, done: false }])
    setTitle('')
  }
  return (
    <section className={panel}>
      <h2 className={heading}>Top 3 priorities</h2>
      <p className="mt-1 text-sm text-muted dark:text-white/60">{tasks.filter((t) => t.done).length} of {tasks.length} completed · Shared with your dashboard</p>
      <ul className="mt-4 space-y-2">
        {[...tasks].sort((a, b) => priorityLevels.indexOf(a.priority) - priorityLevels.indexOf(b.priority)).map((task) => (
          <li key={task.id} className="rounded-xl bg-ivory p-3 dark:bg-white/5">
            {editing?.id === task.id ? (
              <form onSubmit={(e) => {
                e.preventDefault()
                if (!editing.title.trim()) return
                setTasks((previous) => previous.map((t) => t.id === editing.id ? { ...editing, title: editing.title.trim() } : t))
                setEditing(null)
              }} className="space-y-2">
                <input aria-label="Priority title" required maxLength={100} value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} className={field} />
                <select aria-label="Priority level" value={editing.priority} onChange={(e) => setEditing({ ...editing, priority: e.target.value as DailyPriority['priority'] })} className={field}>
                  {priorityLevels.map((p) => <option key={p}>{p}</option>)}
                </select>
                <div className="flex gap-2"><button className={primary}>Save</button><button type="button" onClick={() => setEditing(null)} className={secondary}>Cancel</button></div>
              </form>
            ) : (
              <div className="flex items-center gap-2">
                <input type="checkbox" checked={task.done} aria-label={'Complete ' + task.title}
                  onChange={() => setTasks((previous) => previous.map((t) => t.id === task.id ? { ...t, done: !t.done } : t))}
                  className="h-5 w-5 shrink-0 accent-emerald" />
                <span className={'min-w-0 flex-1 break-words text-sm ' + (task.done ? 'text-muted line-through' : 'text-navy dark:text-white')}>{task.title}</span>
                <span className="text-xs text-muted dark:text-white/60">{task.priority}</span>
                <button aria-label={'Edit ' + task.title} onClick={() => { setEditing(task); setDeleting(null) }} className="cursor-pointer p-1 text-muted dark:text-white/70"><Pencil size={15} /></button>
                <button aria-label={'Remove ' + task.title} onClick={() => {
                  if (deleting === task.id) { setTasks((previous) => previous.filter((t) => t.id !== task.id)); setDeleting(null) }
                  else setDeleting(task.id)
                }} className="cursor-pointer p-1 text-xs text-red-500">{deleting === task.id ? 'Confirm' : <Trash2 size={15} />}</button>
              </div>
            )}
          </li>
        ))}
      </ul>
      {tasks.length < 3 && (
        <form onSubmit={add} className="mt-4 flex flex-wrap gap-2">
          <input required maxLength={100} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Add a priority" aria-label="New priority"
            className={field + ' mt-0 min-w-0 flex-1'} />
          <select aria-label="New priority level" value={level} onChange={(e) => setLevel(e.target.value as DailyPriority['priority'])} className={field + ' mt-0 w-auto'}>
            {priorityLevels.map((p) => <option key={p}>{p}</option>)}
          </select>
          <button className={primary}><Plus size={16} /> Add</button>
        </form>
      )}
    </section>
  )
}

function ScheduleForm({ block, onSave, onCancel }: { block: ScheduleBlock | null; onSave: (b: ScheduleBlock) => void; onCancel: () => void }) {
  const [draft, setDraft] = useState(() => block ?? newScheduleBlock())
  const [error, setError] = useState('')
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!draft.title.trim() || !draft.start) return
    if (draft.end && draft.end <= draft.start) { setError('End time must be after the start time.'); return }
    onSave({ ...draft, title: draft.title.trim() })
  }
  return (
    <form onSubmit={submit} className="space-y-3 rounded-xl border border-gold/40 bg-ivory p-4 dark:bg-white/5">
      <label className="block text-sm text-navy dark:text-white">Activity
        <input autoFocus required maxLength={100} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} className={field} />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm text-navy dark:text-white">Start time
          <input type="time" required value={draft.start} onChange={(e) => setDraft({ ...draft, start: e.target.value })} className={field} />
        </label>
        <label className="text-sm text-navy dark:text-white">End time (optional)
          <input type="time" value={draft.end} onChange={(e) => setDraft({ ...draft, end: e.target.value })} className={field} />
        </label>
      </div>
      {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
      <div className="flex flex-wrap gap-2"><button className={primary}>Save activity</button><button type="button" onClick={onCancel} className={secondary}>Cancel</button></div>
    </form>
  )
}

function DailyDetails({ date, habits, log, toggleFor, entries, onOpenMonth }: {
  date: string
  habits: string[]
  log: ReturnType<typeof useHabits>['log']
  toggleFor: ReturnType<typeof useHabits>['toggleFor']
  entries: CalendarEntry[]
  onOpenMonth: (date: string) => void
}) {
  const [plan, setPlan] = useState(() => loadDailyPlan(date))
  const [editing, setEditing] = useState<ScheduleBlock | 'new' | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [storageError, setStorageError] = useState('')
  const future = date > dateKey(useLocalToday())
  const update = (changes: Partial<DailyPlan>) => setPlan((p) => ({ ...p, ...changes }))
  useEffect(() => {
    try { saveDailyPlan(date, plan); setStorageError('') }
    catch { setStorageError('Changes could not be saved in this browser. Check available storage before closing the page.') }
  }, [date, plan])
  const saveBlock = (block: ScheduleBlock) => {
    update({ schedule: plan.schedule.some((b) => b.id === block.id)
      ? plan.schedule.map((b) => b.id === block.id ? block : b) : [...plan.schedule, block] })
    setEditing(null)
  }
  const schedule = [
    ...plan.schedule.map((block) => ({ id: block.id, title: block.title, time: block.start, end: block.end, kind: 'Activity', block })),
    ...entries.map((entry) => ({ id: entry.id, title: entry.title, time: entry.time, end: '', kind: entry.kind, block: null })),
  ].sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99'))

  return (
    <div className="space-y-6">
      {storageError && <p role="alert" className="text-sm text-red-500">{storageError}</p>}
      <div className="grid gap-4 xl:grid-cols-2">
        <DailyPriorities date={date} />
        <section className={panel}>
          <h2 className={heading}>Habits for this day</h2>
          <p className="mt-1 text-sm text-muted dark:text-white/60">{habits.filter((h) => log[date]?.includes(h)).length} of {habits.length} completed</p>
          {!habits.length && <p className="mt-3 text-sm text-muted dark:text-white/60">No habits added yet. Add them on your dashboard.</p>}
          <div className="mt-4 space-y-2">
            {habits.map((habit) => <label key={habit} className="flex items-center gap-3 rounded-xl bg-ivory p-3 text-sm text-navy dark:bg-white/5 dark:text-white">
              <input type="checkbox" checked={log[date]?.includes(habit) ?? false} disabled={future}
                onChange={() => toggleFor(habit, date)} className="h-5 w-5 accent-emerald" />
              {habit}
            </label>)}
          </div>
          {future && <p className="mt-3 text-xs text-muted dark:text-white/60">Habit check-ins become available on this date.</p>}
        </section>
      </div>
      <PlannerChecklist key={date} title="To-do list" placeholder="Add a task" items={plan.todos} onChange={(todos) => update({ todos })} />
      <section className={panel + ' space-y-3'}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className={heading}>Daily schedule</h2>
          <button onClick={() => onOpenMonth(date)} className={secondary}>Open monthly calendar</button>
        </div>
        {!schedule.length && <p className="text-sm text-muted dark:text-white/60">No activities or appointments for this day.</p>}
        {schedule.map((item) => (
          <div key={item.kind + item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-ivory p-3 dark:bg-white/5">
            <div className="min-w-0">
              <p className="flex items-center gap-1 text-xs text-muted dark:text-white/60"><Clock size={14} /> {item.time || 'Any time'}{item.end ? ' – ' + item.end : ''} · {item.kind}</p>
              <p className="break-words text-sm font-medium text-navy dark:text-white">{item.title}</p>
              {!item.block && <p className="text-xs text-muted dark:text-white/60">From monthly calendar</p>}
            </div>
            {item.block && <div className="flex gap-2">
              <button onClick={() => { setEditing(item.block); setDeleting(null) }} className={secondary}><Pencil size={14} /> Edit</button>
              <button onClick={() => {
                if (deleting === item.id) { update({ schedule: plan.schedule.filter((b) => b.id !== item.id) }); setDeleting(null) }
                else setDeleting(item.id)
              }} className={secondary}><Trash2 size={14} /> {deleting === item.id ? 'Confirm' : 'Remove'}</button>
            </div>}
          </div>
        ))}
        {editing ? <ScheduleForm key={editing === 'new' ? 'new' : editing.id} block={editing === 'new' ? null : editing}
          onSave={saveBlock} onCancel={() => setEditing(null)} /> :
          <button onClick={() => setEditing('new')} className={primary}><Plus size={16} /> Add timed activity</button>}
      </section>
      <section className={panel}>
        <h2 className={heading}>Daily reflection</h2>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          {([
            ['gratitude', 'What are you grateful for today?'],
            ['affirmation', 'Daily affirmation'],
            ['notes', 'Notes and reminders'],
          ] as const).map(([key, label]) => <label key={key} className={'text-sm font-medium text-navy dark:text-white ' + (key === 'notes' ? 'lg:col-span-2' : '')}>
            {label}
            <textarea rows={key === 'notes' ? 4 : 3} maxLength={10000} value={plan[key]} onChange={(e) => update({ [key]: e.target.value })} className={field} />
          </label>)}
        </div>
        <p role="status" className="mt-2 text-xs text-muted dark:text-white/60">{storageError ? 'Not saved' : 'Changes save automatically in this browser'}</p>
      </section>
    </div>
  )
}

export default function DailyPlanner({ initialDate, onOpenMonth }: { initialDate: string | null; onOpenMonth: (date: string) => void }) {
  const [date, setDate] = useState(() => initialDate ?? dateKey(new Date()))
  const [monthlyPlans] = useState(loadMonthlyPlans)
  const { habits, log, toggleFor } = useHabits()
  const today = dateKey(useLocalToday())
  const entries = (monthlyPlans[date.slice(0, 7)]?.entries ?? []).filter((e) => e.date === date)
  const jump = (value: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return
    const parsed = weekDate(value)
    if (!Number.isNaN(parsed.getTime()) && dateKey(parsed) === value) setDate(value)
  }
  return (
    <div className="space-y-6">
      <header className="rounded-3xl bg-navy p-6 text-white sm:p-9">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold">Planning</p>
        <h1 className="mt-2 font-heading text-4xl font-bold sm:text-5xl">Daily Planner</h1>
        <p className="mt-2 text-sm text-white/75">Focus on today’s priorities, activities and reflections.</p>
      </header>
      <div className={panel + ' flex flex-wrap items-center justify-between gap-3'}>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => setDate(shiftDay(date, -1))} aria-label="Previous day" className={secondary}><ChevronLeft size={17} /></button>
          <h2 className={heading}>{formatDay(date)}{date === today ? ' · Today' : ''}</h2>
          <button onClick={() => setDate(shiftDay(date, 1))} aria-label="Next day" className={secondary}><ChevronRight size={17} /></button>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <label className="text-xs text-muted dark:text-white/60">Choose date
            <input type="date" value={date} onChange={(e) => jump(e.target.value)}
              className="mt-1 block rounded-lg border border-navy/15 bg-ivory px-3 py-2 text-sm text-navy dark:border-white/15 dark:bg-navy dark:text-white" />
          </label>
          <button onClick={() => setDate(today)} className={secondary}>Today</button>
        </div>
      </div>
      <DailyDetails key={date} date={date} habits={habits} log={log} toggleFor={toggleFor} entries={entries} onOpenMonth={onOpenMonth} />
    </div>
  )
}