import { useState, type FormEvent } from 'react'
import { Archive, Flame, Plus } from 'lucide-react'
import { dayKey, type useHabits } from './useHabits'

export default function HabitPreview({ habits, addHabit, archiveHabit, log, toggle, streak, storageError }: ReturnType<typeof useHabits>) {
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const completed = (key: string) => habits.filter((h) => log[key]?.includes(h)).length
  const percentFor = (key: string) => (habits.length ? Math.round((completed(key) / habits.length) * 100) : 0)

  const add = (e: FormEvent) => {
    e.preventDefault()
    if (!addHabit(name)) { setError('Enter a unique habit name, or restore it in Habit Tracker.'); return }
    setName('')
    setError('')
  }

  return (
    <section className="dashboard-panel visual-panel" data-visual="planning">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-heading text-2xl font-bold text-navy dark:text-white">Building Consistency</h2>
        <p className="flex items-center gap-1 text-sm font-medium text-navy dark:text-white">
          <Flame size={18} className="text-gold" /> {streak}-day streak
        </p>
      </div>
      <p className="mt-1 text-sm text-muted dark:text-white/60">Today: {percentFor(dayKey())}% complete</p>

      <ul className="mt-5 space-y-2">
        {habits.length === 0 && <li className="text-sm text-muted dark:text-white/60">Add your first habit.</li>}
        {habits.map((habit) => (
          <li key={habit} className="flex items-center gap-3 rounded-xl bg-ivory p-3 dark:bg-white/5">
            <input
              type="checkbox"
              checked={log[dayKey()]?.includes(habit) ?? false}
              onChange={() => toggle(habit)}
              aria-label={habit}
              className="h-5 w-5 accent-emerald"
            />
            <span className="min-w-0 flex-1 break-words text-navy dark:text-white">{habit}</span>
            <button
              onClick={() => archiveHabit(habit)}
              aria-label={`Archive ${habit}`} title="Archive habit and keep its history"
              className="cursor-pointer text-muted hover:text-red-500"
            >
              <Archive size={16} />
            </button>
          </li>
        ))}
      </ul>

      <form onSubmit={add} className="mt-4 flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={60}
          placeholder="Add a habit"
          aria-label="Habit name"
          className="min-w-0 flex-1 rounded-lg border border-navy/10 bg-ivory px-3 py-2 text-sm text-navy outline-none focus:border-gold dark:border-white/10 dark:bg-white/5 dark:text-white"
        />
        <button type="submit" className="flex cursor-pointer items-center gap-1 rounded-lg bg-emerald px-4 py-2 text-sm text-white">
          <Plus size={16} /> Add
        </button>
      </form>

      {error && <p role="alert" className="mt-2 text-sm text-red-500">{error}</p>}
      {storageError && <p role="alert" className="mt-2 text-sm text-red-500">{storageError}</p>}
      <p className="mt-6 text-sm font-medium text-navy dark:text-white">Last 7 days</p>
      <div className="mt-3 flex gap-2">
        {[6, 5, 4, 3, 2, 1, 0].map((ago) => {
          const key = dayKey(ago)
          const label = new Date(`${key}T12:00`).toLocaleDateString('en-GB', { weekday: 'short' })
          return (
            <div key={key} className="flex-1 text-center" title={`${label}: ${percentFor(key)}%`}>
              <div className="flex h-20 items-end overflow-hidden rounded-md bg-navy/10 dark:bg-white/10">
                <div className="w-full bg-emerald" style={{ height: `${percentFor(key)}%` }} />
              </div>
              <p className="mt-1 text-xs text-muted dark:text-white/60">{label}</p>
            </div>
          )
        })}
      </div>
    </section>
  )
}