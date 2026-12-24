import { useEffect, useState } from 'react'
import { CalendarDays, Check, ChevronLeft, ChevronRight, Flag } from 'lucide-react'
import type { Goal } from './goals'
import { dateKey, loadMonthlyPlans, type CalendarEntry } from './monthlyPlannerData'
import { useHabits } from './useHabits'
import PlannerChecklist from './PlannerChecklist'
import { useLocalToday } from './useLocalToday'
import {
  emptyWeek, initialWeek, loadWeeklyPlans, saveWeeklyPlans, shiftWeek,
  weekDate, weekDays, weekLabel, weekStart, type WeeklyPlan,
} from './weeklyPlannerData'

const panel = 'rounded-2xl border border-navy/10 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-white/5 sm:p-6'
const heading = 'font-heading text-2xl font-bold text-navy dark:text-white'
const secondary = 'inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-navy/15 px-3 py-2 text-sm font-medium text-navy hover:border-gold dark:border-white/20 dark:text-white'
const field = 'mt-1 w-full rounded-lg border border-navy/15 bg-ivory px-3 py-2 text-navy dark:border-white/15 dark:bg-navy dark:text-white'

export default function WeeklyPlanner({ goals, onOpenMonth, onOpenDay, onOpenGoals }: {
  goals: Goal[]
  onOpenMonth: (date: string) => void
  onOpenDay: (date: string) => void
  onOpenGoals: () => void
}) {
  const [plans, setPlans] = useState(loadWeeklyPlans)
  const [week, setWeek] = useState(initialWeek)
  const [monthlyPlans] = useState(loadMonthlyPlans)
  const [storageError, setStorageError] = useState('')
  const { habits, log } = useHabits()
  const days = weekDays(week)
  const today = dateKey(useLocalToday())
  const plan = plans[week] ?? emptyWeek()
  const monthKeys = [...new Set(days.map((d) => d.slice(0, 7)))]
  const entries: CalendarEntry[] = monthKeys.flatMap((key) => monthlyPlans[key]?.entries ?? [])
    .filter((e) => days.includes(e.date))
    .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time))
  const deadlines = goals.filter((g) => days.includes(g.deadline))
  const checks = days.reduce((sum, day) => sum + habits.filter((h) => log[day]?.includes(h)).length, 0)
  const possible = habits.length * 7
  const percent = possible ? Math.round(checks / possible * 100) : 0

  useEffect(() => {
    try { saveWeeklyPlans(plans); setStorageError('') }
    catch { setStorageError('Changes could not be saved in this browser. Check available storage before closing the page.') }
  }, [plans])

  const update = (changes: Partial<WeeklyPlan>) =>
    setPlans((p) => ({ ...p, [week]: { ...(p[week] ?? emptyWeek()), ...changes } }))

  const jump = (value: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return
    const date = weekDate(value)
    if (!Number.isNaN(date.getTime()) && dateKey(date) === value) setWeek(weekStart(date))
  }

  return (
    <div className="space-y-6">
      <header className="rounded-3xl bg-navy p-6 text-white sm:p-9">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold">Planning</p>
        <h1 className="mt-2 font-heading text-4xl font-bold sm:text-5xl">Weekly Planner</h1>
        <p className="mt-2 text-sm text-white/75">Plan the week, keep track of habits and review what you learned.</p>
      </header>
      {storageError && <p role="alert" className="rounded-lg bg-red-500/10 p-3 text-sm text-red-500">{storageError}</p>}
      <div className={panel + ' flex flex-wrap items-center justify-between gap-3'}>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => setWeek(shiftWeek(week, -1))} aria-label="Previous week" className={secondary}><ChevronLeft size={17} /></button>
          <h2 className={heading}>{weekLabel(week)}</h2>
          <button onClick={() => setWeek(shiftWeek(week, 1))} aria-label="Next week" className={secondary}><ChevronRight size={17} /></button>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <label className="text-xs text-muted dark:text-white/60">Jump to date
            <input type="date" value={week} onChange={(e) => jump(e.target.value)}
              className="mt-1 block rounded-lg border border-navy/15 bg-ivory px-3 py-2 text-sm text-navy dark:border-white/15 dark:bg-navy dark:text-white" />
          </label>
          <button onClick={() => setWeek(weekStart(new Date()))} className={secondary}>This week</button>
        </div>
      </div>

      <section>
        <h2 className={heading + ' mb-3'}>Monday to Sunday</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-7">
          {days.map((day) => {
            const date = weekDate(day)
            const dayEntries = entries.filter((e) => e.date === day)
            const due = deadlines.filter((g) => g.deadline === day)
            const habitCount = habits.filter((h) => log[day]?.includes(h)).length
            return (
              <article key={day} className={panel + (day === today ? ' border-emerald' : '')}>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted dark:text-white/60">
                  {date.toLocaleDateString('en-GB', { weekday: 'long' })}{day === today ? ' · Today' : ''}
                </p>
                <h3 className="mt-1 font-heading text-xl font-bold text-navy dark:text-white">
                  {date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                </h3>
                <div className="mt-3 space-y-2">
                  {dayEntries.map((entry) => (
                    <div key={entry.id} className="rounded-lg bg-ivory p-2 dark:bg-white/5">
                      <p className="break-words text-sm font-medium text-navy dark:text-white">{entry.title}</p>
                      <p className="text-xs text-muted dark:text-white/60">{entry.kind}{entry.time ? ' · ' + entry.time : ''}</p>
                    </div>
                  ))}
                  {due.map((goal) => (
                    <div key={goal.id} className="rounded-lg border border-gold/40 p-2">
                      <p className="break-words text-sm text-navy dark:text-white">{goal.title}</p>
                      <p className="text-xs text-muted dark:text-white/60">Goal deadline{goal.done ? ' · Completed' : ''}</p>
                    </div>
                  ))}
                  {!dayEntries.length && !due.length && <p className="text-xs text-muted dark:text-white/60">No events or deadlines</p>}
                </div>
                <p className="mt-3 flex items-center gap-1 text-xs text-muted dark:text-white/60"><Check size={14} /> {habitCount}/{habits.length} habits</p>
                <button onClick={() => onOpenDay(day)} className="mt-3 cursor-pointer text-left text-xs font-medium text-emerald hover:underline dark:text-gold">
                  Plan this day <span aria-hidden="true">→</span>
                </button>
              </article>
            )
          })}
        </div>
        <button onClick={onOpenGoals} className={secondary + ' mt-3'}><Flag size={15} /> View annual goals</button>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <PlannerChecklist key={'goals-' + week} title="Weekly goals" items={plan.goals} onChange={(items) => update({ goals: items })} />
        <PlannerChecklist key={'priorities-' + week} title="Weekly priorities" items={plan.priorities} onChange={(items) => update({ priorities: items })} />
      </div>

      {monthKeys.some((key) => monthlyPlans[key]?.goals.length || monthlyPlans[key]?.priorities.length) && (
        <section className={panel}>
          <h2 className={heading}>Monthly focus</h2>
          <p className="mt-1 text-sm text-muted dark:text-white/60">Goals and priorities from the months covered by this week.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {monthKeys.map((key) => {
              const monthly = monthlyPlans[key]
              if (!monthly || (!monthly.goals.length && !monthly.priorities.length)) return null
              return (
                <div key={key} className="rounded-xl bg-ivory p-4 dark:bg-white/5">
                  <h3 className="font-semibold text-navy dark:text-white">{weekDate(key + '-01').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</h3>
                  {(['goals', 'priorities'] as const).map((type) => monthly[type].length > 0 && (
                    <div key={type} className="mt-2">
                      <p className="text-xs font-medium capitalize text-muted dark:text-white/60">{type}</p>
                      <ul className="mt-1 list-disc pl-4 text-sm text-navy dark:text-white">
                        {monthly[type].map((item) => <li key={item.id} className={item.done ? 'line-through opacity-60' : ''}>{item.title}</li>)}
                      </ul>
                    </div>
                  ))}
                  <button onClick={() => onOpenMonth(key + '-01')} className="mt-3 cursor-pointer text-sm text-emerald hover:underline dark:text-gold">Open monthly planner</button>
                </div>
              )
            })}
          </div>
        </section>
      )}

      <section className={panel}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className={heading}>Habit summary</h2>
          <p className="text-sm text-muted dark:text-white/60">{checks} of {possible} check-ins · {percent}%</p>
        </div>
        <div role="progressbar" aria-label="Weekly habit check-ins" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}
          className="mt-3 h-2 overflow-hidden rounded-full bg-navy/10 dark:bg-white/10">
          <div className="h-full bg-emerald" style={{ width: percent + '%' }} />
        </div>
        {!habits.length && <p className="mt-3 text-sm text-muted dark:text-white/60">Add habits from the dashboard to see them here.</p>}
        <div className="mt-4 space-y-3">
          {habits.map((habit) => {
            const count = days.filter((day) => log[day]?.includes(habit)).length
            return (
              <div key={habit} className="rounded-xl bg-ivory p-3 dark:bg-white/5">
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <p className="break-words text-sm font-medium text-navy dark:text-white">{habit}</p>
                  <p className="text-xs text-muted dark:text-white/60">{count}/7 days</p>
                </div>
                <div className="mt-2 grid grid-cols-7 gap-1 sm:gap-2">
                  {days.map((day) => {
                    const done = log[day]?.includes(habit) ?? false
                    return <div key={day} aria-label={day + (done ? ' completed' : ' not completed')}
                      className={'rounded-md py-1 text-center text-xs ' + (done ? 'bg-emerald text-white' : 'bg-navy/5 text-muted dark:bg-white/10 dark:text-white/60')}>
                      {weekDate(day).toLocaleDateString('en-GB', { weekday: 'short' })}
                    </div>
                  })}
                </div>
              </div>
            )
          })}
        </div>
        <p className="mt-3 text-xs text-muted dark:text-white/60">The percentage uses all seven days and your current habit list.</p>
      </section>

      <section className={panel}>
        <h2 className={heading}>Weekly review</h2>
        <p className="mt-1 text-sm text-muted dark:text-white/60">Reflect on the week and prepare for the next one.</p>
        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          {([
            ['wins', 'What went well?'],
            ['lessons', 'What did you learn?'],
            ['next', 'What will you focus on next week?'],
          ] as const).map(([key, prompt]) => (
            <label key={key} className="text-sm font-medium text-navy dark:text-white">{prompt}
              <textarea rows={5} maxLength={5000} value={plan.review[key]}
                onChange={(e) => update({ review: { ...plan.review, [key]: e.target.value } })} className={field} />
            </label>
          ))}
        </div>
        <p role="status" className="mt-2 text-xs text-muted dark:text-white/60">{storageError ? 'Not saved' : 'Changes save automatically in this browser'}</p>
      </section>
      <p className="flex items-center gap-2 text-xs text-muted dark:text-white/60"><CalendarDays size={15} /> Events and deadlines come from your monthly planner and annual goals.</p>
    </div>
  )
}