import { dateKey, planId, type PlanItem } from './monthlyPlannerData'
import { weekDate } from './weeklyPlannerData'

export type ScheduleBlock = { id: string; title: string; start: string; end: string }
export type DailyPlan = {
  todos: PlanItem[]
  schedule: ScheduleBlock[]
  gratitude: string
  affirmation: string
  notes: string
}

export function emptyDay(): DailyPlan {
  return { todos: [], schedule: [], gratitude: '', affirmation: '', notes: '' }
}

export function loadDailyPlan(date: string): DailyPlan {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem('dailyPlan-' + date) ?? 'null')
    return saved && typeof saved === 'object' && !Array.isArray(saved) ? saved as DailyPlan : emptyDay()
  } catch { return emptyDay() }
}

export function saveDailyPlan(date: string, plan: DailyPlan) {
  localStorage.setItem('dailyPlan-' + date, JSON.stringify(plan))
}

export function shiftDay(key: string, amount: number): string {
  const day = weekDate(key)
  day.setDate(day.getDate() + amount)
  return dateKey(day)
}

export function newScheduleBlock(): ScheduleBlock {
  return { id: planId(), title: '', start: '', end: '' }
}