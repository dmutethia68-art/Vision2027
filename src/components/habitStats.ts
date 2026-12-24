import { dateKey } from './monthlyPlannerData'
import type { Log } from './useHabits'

export function shiftHabitDay(key: string, amount: number): string {
  const day = new Date(key + 'T12:00:00')
  day.setDate(day.getDate() + amount)
  return dateKey(day)
}

export function streakStats(log: Log, names: string[], today: string): { current: number; best: number } {
  const dates = Object.keys(log).filter((day) => day <= today && names.some((name) => log[day]?.includes(name))).sort()
  const checked = new Set(dates)
  let current = 0
  for (let day = checked.has(today) ? today : shiftHabitDay(today, -1); checked.has(day); day = shiftHabitDay(day, -1)) current++
  let best = 0
  let run = 0
  let previous = ''
  for (const day of dates) {
    run = previous && shiftHabitDay(previous, 1) === day ? run + 1 : 1
    best = Math.max(best, run)
    previous = day
  }
  return { current, best }
}

export function habitPeriodStats(days: string[], habits: string[], log: Log, today: string) {
  const elapsed = days.filter((day) => day <= today)
  const checks = elapsed.reduce((sum, day) => sum + habits.filter((h) => log[day]?.includes(h)).length, 0)
  const possible = elapsed.length * habits.length
  return { checks, possible, percent: possible ? Math.round(checks / possible * 100) : 0 }
}