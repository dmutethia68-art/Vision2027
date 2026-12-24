import { useEffect, useState } from 'react'
import { animate, motion, useReducedMotion } from 'framer-motion'
import { CalendarDays, Flame, Target, Trophy } from 'lucide-react'
import type { Goal } from './goals'
import type { Log } from './useHabits'
import { dateKey } from './monthlyPlannerData'
import { shiftHabitDay } from './habitStats'
import { useLocalToday } from './useLocalToday'

function CountUp({ to }: { to: number }) {
  const reduce = useReducedMotion()
  const [value, setValue] = useState(to)
  useEffect(() => {
    if (reduce) return
    const controls = animate(value, to, { duration: 0.65, onUpdate: (v) => setValue(Math.round(v)) })
    return () => controls.stop()
    // Animate when the target changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [to, reduce])
  return <>{reduce ? to : value}</>
}

export default function StatsCards({ streak, goals, log }: { streak: number; goals: Goal[]; log: Log }) {
  const now = useLocalToday()
  const today = dateKey(now)
  const total = goals.length
  const done = goals.filter((g) => g.done).length
  const percent = total ? Math.round(done / total * 100) : 0
  const dayNumber = Math.floor((Date.UTC(2027, now.getMonth(), now.getDate()) - Date.UTC(2027, 0, 1)) / 86400000)
  const days = now.getFullYear() < 2027 ? Math.round((Date.UTC(2027, 0, 1) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000)
    : now.getFullYear() === 2027 ? 364 - dayNumber : 0
  const calendarLabel = now.getFullYear() < 2027 ? 'Days to 2027' : now.getFullYear() === 2027 ? 'Days remaining' : '2027 complete'
  const cards = [
    { label: 'Goals completed', value: percent, suffix: '%', note: 'Of all your goals', icon: Target, color: 'emerald' },
    { label: 'Goals achieved', value: done, suffix: '', note: 'Of ' + total + ' goals', icon: Trophy, color: 'gold' },
    { label: calendarLabel, value: days, suffix: '', note: now.getFullYear() < 2027 ? 'Time to prepare' : 'After today', icon: CalendarDays, color: 'blue' },
    { label: 'Habit streak', value: streak, suffix: ' days', note: 'Consecutive days', icon: Flame, color: 'rose' },
  ]
  return <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
    {cards.map(({ label, value, suffix, note, icon: Icon, color }, index) => <motion.article key={label}
      data-visual={['summit', 'summit', 'calendar', 'planning'][index]} className={'dashboard-stat dashboard-stat-' + color} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: index * 0.055 }}>
      <div className="dashboard-stat-icon"><Icon size={20} strokeWidth={1.8} /></div>
      <p className="dashboard-stat-label">{label}</p>
      <p className="dashboard-stat-value"><CountUp to={value} />{suffix}</p>
      <p className="dashboard-stat-note">{note}</p>
      {index === 0 ? <div className="dashboard-stat-track"><span style={{ width: percent + '%' }} /></div>
        : index === 3 ? <div className="dashboard-stat-days" aria-label="Habit activity over the last seven days">
          {[6, 5, 4, 3, 2, 1, 0].map((ago) => <span key={ago} className={log[shiftHabitDay(today, -ago)]?.length ? 'filled' : ''} />)}
        </div>
          : <div className="dashboard-stat-rule" />}
    </motion.article>)}
  </div>
}
