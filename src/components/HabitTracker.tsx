import { useState, type FormEvent } from 'react'
import { Archive, ChevronLeft, ChevronRight, Flame, Pencil, Plus, RotateCcw, Trophy } from 'lucide-react'
import { calendarDays, dateKey, monthDate, monthKey, shiftMonth } from './monthlyPlannerData'
import { shiftWeek, weekDate, weekDays, weekLabel, weekStart } from './weeklyPlannerData'
import { habitPeriodStats, streakStats } from './habitStats'
import { useHabits } from './useHabits'
import { useLocalToday } from './useLocalToday'

const panel = 'rounded-2xl border border-navy/10 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-white/5 sm:p-6'
const heading = 'font-heading text-2xl font-bold text-navy dark:text-white'
const field = 'rounded-lg border border-navy/15 bg-ivory px-3 py-2 text-sm text-navy dark:border-white/15 dark:bg-navy dark:text-white'
const primary = 'inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-emerald px-4 py-2 text-sm font-medium text-white'
const secondary = 'inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-navy/15 px-3 py-2 text-sm font-medium text-navy hover:border-gold dark:border-white/20 dark:text-white'
const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export default function HabitTracker() {
  const tracker = useHabits()
  const { habits, archivedHabits, log, toggleFor, addHabit, renameHabit, archiveHabit, restoreHabit, storageError } = tracker
  const [view, setView] = useState<'Week' | 'Month'>('Week')
  const [anchor, setAnchor] = useState(() => dateKey(new Date()))
  const [selected, setSelected] = useState(anchor)
  const [name, setName] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [error, setError] = useState('')
  const today = dateKey(useLocalToday())
  const week = weekStart(weekDate(anchor))
  const month = monthKey(weekDate(anchor))
  const days = view === 'Week' ? weekDays(week) : calendarDays(month).filter((d) => d.inMonth).map((d) => d.date)
  const stats = habitPeriodStats(days, habits, log, today)
  const streak = streakStats(log, habits, today)
  const monthTitle = monthDate(month).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
  const selectedDay = monthKey(weekDate(selected)) === month ? selected : month + '-01'
  const count = (day: string) => habits.filter((h) => log[day]?.includes(h)).length
  const go = (amount: number) => {
    const next = view === 'Week' ? shiftWeek(week, amount) : shiftMonth(month, amount) + '-01'
    setAnchor(next)
    setSelected(next)
  }
  const jump = (value: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return
    const date = weekDate(value)
    if (Number.isNaN(date.getTime()) || dateKey(date) !== value) return
    setAnchor(value)
    setSelected(value)
  }
  const add = (e: FormEvent) => {
    e.preventDefault()
    if (!addHabit(name)) { setError('Enter a unique name, or restore the archived habit below.'); return }
    setName('')
    setError('')
  }
  const rename = (e: FormEvent) => {
    e.preventDefault()
    if (!editing || !renameHabit(editing, editName)) { setError('Choose a unique, non-empty habit name.'); return }
    setEditing(null)
    setError('')
  }
  return (
    <div className="space-y-6">
      <header className="rounded-3xl bg-navy p-6 text-white sm:p-9">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold">Consistency</p>
        <h1 className="mt-2 font-heading text-4xl font-bold sm:text-5xl">Habit Tracker</h1>
        <p className="mt-2 text-sm text-white/75">Record daily check-ins and see how your habits build over time.</p>
      </header>
      {(error || storageError) && <p role="alert" className="rounded-lg bg-red-500/10 p-3 text-sm text-red-500">{error || storageError}</p>}
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: 'Current streak', value: streak.current + (streak.current === 1 ? ' day' : ' days'), icon: Flame },
          { label: 'Best streak', value: streak.best + (streak.best === 1 ? ' day' : ' days'), icon: Trophy },
          { label: 'Period completion', value: stats.percent + '%', icon: RotateCcw },
        ].map(({ label, value, icon: Icon }) => <article key={label} className={panel}>
          <div className="flex items-center justify-between"><p className="text-sm text-muted dark:text-white/60">{label}</p><Icon size={20} className="text-gold" /></div>
          <p className="mt-2 font-heading text-3xl font-bold text-navy dark:text-white">{value}</p>
        </article>)}
      </div>
      <section className={panel + ' space-y-4'}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className={heading}>Check-ins</h2>
          <div className="flex gap-2" aria-label="Tracker view">
            {(['Week', 'Month'] as const).map((v) => <button key={v} onClick={() => setView(v)} aria-pressed={view === v}
              className={view === v ? primary : secondary}>{v}</button>)}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={() => go(-1)} aria-label={'Previous ' + view.toLowerCase()} className={secondary}><ChevronLeft size={16} /></button>
            <h3 className="font-semibold text-navy dark:text-white">{view === 'Week' ? weekLabel(week) : monthTitle}</h3>
            <button onClick={() => go(1)} aria-label={'Next ' + view.toLowerCase()} className={secondary}><ChevronRight size={16} /></button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="text-xs text-muted dark:text-white/60">Choose date
              <input type="date" value={anchor} onChange={(e) => jump(e.target.value)} className={field + ' mt-1 block'} />
            </label>
            <button onClick={() => jump(today)} className={secondary}>Today</button>
          </div>
        </div>
        <p className="text-sm text-muted dark:text-white/60">{stats.checks} of {stats.possible} check-ins through today in this period.</p>
        {!habits.length && <p className="text-sm text-muted dark:text-white/60">Add a habit below to begin tracking.</p>}
        {view === 'Week' ? (
          <div className="space-y-3">
            {habits.map((habit) => {
              const habitStreak = streakStats(log, [habit], today)
              return <div key={habit} className="rounded-xl bg-ivory p-3 dark:bg-white/5 sm:p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="break-words font-medium text-navy dark:text-white">{habit}</p>
                  <p className="text-xs text-muted dark:text-white/60">Current {habitStreak.current} · Best {habitStreak.best} {habitStreak.best === 1 ? 'day' : 'days'}</p>
                </div>
                <div className="mt-3 grid grid-cols-7 gap-1 sm:gap-3">
                  {days.map((day) => <label key={day} className="flex flex-col items-center gap-1 text-xs text-muted dark:text-white/60">
                    {weekDate(day).toLocaleDateString('en-GB', { weekday: 'short' })}
                    <input type="checkbox" checked={log[day]?.includes(habit) ?? false} disabled={day > today}
                      onChange={() => toggleFor(habit, day)} aria-label={habit + ', ' + day} className="h-5 w-5 accent-emerald" />
                    {weekDate(day).getDate()}
                  </label>)}
                </div>
              </div>
            })}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-7 gap-1 sm:gap-2">
              {weekdays.map((day) => <div key={day} className="text-center text-xs text-muted dark:text-white/60">{day}</div>)}
              {calendarDays(month).map((cell) => <button key={cell.date} disabled={!cell.inMonth}
                onClick={() => setSelected(cell.date)} aria-label={cell.date + ', ' + count(cell.date) + ' habits completed'}
                aria-pressed={selectedDay === cell.date}
                className={'min-h-12 min-w-0 rounded-lg border p-1 text-left text-sm sm:min-h-16 sm:p-2 ' + (!cell.inMonth
                  ? 'border-transparent text-muted/40' : selectedDay === cell.date ? 'border-emerald bg-emerald/10 text-navy dark:text-white'
                    : 'cursor-pointer border-navy/10 text-navy hover:border-gold dark:border-white/10 dark:text-white')}>
                {cell.day}
                {cell.inMonth && <span className="block text-[10px] text-emerald dark:text-gold">{count(cell.date)}/{habits.length}</span>}
              </button>)}
            </div>
            <div className="rounded-xl bg-ivory p-4 dark:bg-white/5">
              <h3 className="font-semibold text-navy dark:text-white">{weekDate(selectedDay).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</h3>
              <div className="mt-2 space-y-2">
                {habits.map((habit) => <label key={habit} className="flex items-center gap-2 text-sm text-navy dark:text-white">
                  <input type="checkbox" checked={log[selectedDay]?.includes(habit) ?? false} disabled={selectedDay > today}
                    onChange={() => toggleFor(habit, selectedDay)} className="h-5 w-5 accent-emerald" /> {habit}
                </label>)}
              </div>
            </div>
          </div>
        )}
        <p className="text-xs text-muted dark:text-white/60">Future check-ins are disabled. Streaks count consecutive days with at least one check-in.</p>
      </section>

      <section className={panel}>
        <h2 className={heading}>Progress chart</h2>
        <p className="mt-1 text-sm text-muted dark:text-white/60">Daily completion across your current habits.</p>
        <div className="mt-5 flex h-40 items-end gap-1 border-b border-navy/15 dark:border-white/15 sm:gap-2">
          {days.map((day) => {
            const percent = habits.length ? Math.round(count(day) / habits.length * 100) : 0
            return <div key={day} className="flex h-full min-w-0 flex-1 flex-col justify-end" role="img"
              aria-label={day + ': ' + (day > today ? 'future day' : percent + '% complete')} title={day + ' · ' + (day > today ? 'Future' : percent + '%')}>
              <div className="w-full rounded-t-sm bg-emerald" style={{ height: (day > today ? 0 : percent) + '%' }} />
              {day > today && <div className="h-1 w-full rounded-t-sm bg-navy/10 dark:bg-white/10" />}
            </div>
          })}
        </div>
        <div className="mt-1 flex justify-between text-xs text-muted dark:text-white/60">
          <span>{view === 'Week' ? 'Mon' : '1'}</span><span>{view === 'Week' ? 'Sun' : days.length}</span>
        </div>
        <p className="mt-3 text-xs text-muted dark:text-white/60">Completion uses the current habit list for every elapsed day in the selected period.</p>
      </section>

      <section className={panel + ' space-y-4'}>
        <h2 className={heading}>Manage habits</h2>
        <form onSubmit={add} className="flex flex-wrap gap-2">
          <input required maxLength={60} value={name} onChange={(e) => setName(e.target.value)}
            aria-label="New habit name" placeholder="Add a habit" className={field + ' min-w-0 flex-1'} />
          <button className={primary}><Plus size={16} /> Add habit</button>
        </form>
        {editing && <form onSubmit={rename} className="flex flex-wrap gap-2">
          <input required maxLength={60} aria-label="Rename habit" value={editName} onChange={(e) => setEditName(e.target.value)} className={field + ' min-w-0 flex-1'} />
          <button className={primary}>Save name</button>
          <button type="button" onClick={() => { setEditing(null); setError('') }} className={secondary}>Cancel</button>
        </form>}
        <div className="space-y-2">
          {habits.map((habit) => <div key={habit} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-ivory p-3 dark:bg-white/5">
            <span className="break-words text-sm font-medium text-navy dark:text-white">{habit}</span>
            <div className="flex gap-2">
              <button onClick={() => { setEditing(habit); setEditName(habit); setError('') }} className={secondary}><Pencil size={14} /> Rename</button>
              <button onClick={() => { archiveHabit(habit); if (editing === habit) setEditing(null) }} className={secondary}><Archive size={14} /> Archive</button>
            </div>
          </div>)}
        </div>
        {archivedHabits.length > 0 && <div className="space-y-2">
          <h3 className="font-semibold text-navy dark:text-white">Archived habits</h3>
          {archivedHabits.map((habit) => <div key={habit} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-ivory p-3 dark:bg-white/5">
            <span className="text-sm text-navy dark:text-white">{habit}</span>
            <button onClick={() => restoreHabit(habit)} className={secondary}><RotateCcw size={14} /> Restore</button>
          </div>)}
        </div>}
        <p className="text-xs text-muted dark:text-white/60">Renaming keeps past check-ins. Archiving preserves history and can be reversed here.</p>
      </section>
    </div>
  )
}