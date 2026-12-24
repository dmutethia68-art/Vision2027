import type { PlanItem } from './monthlyPlannerData'

export type WeeklyPlan = {
  goals: PlanItem[]
  priorities: PlanItem[]
  review: { wins: string; lessons: string; next: string }
}
export type WeeklyPlans = Record<string, WeeklyPlan>

export function emptyWeek(): WeeklyPlan {
  return { goals: [], priorities: [], review: { wins: '', lessons: '', next: '' } }
}

export function loadWeeklyPlans(): WeeklyPlans {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem('weeklyPlans-2027') ?? '{}')
    return saved && typeof saved === 'object' && !Array.isArray(saved) ? saved as WeeklyPlans : {}
  } catch { return {} }
}

export function saveWeeklyPlans(plans: WeeklyPlans) {
  localStorage.setItem('weeklyPlans-2027', JSON.stringify(plans))
}

function keyOf(date: Date) {
  return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0')
}

export function weekDate(key: string): Date {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year, month - 1, day, 12)
}

export function weekStart(date: Date): string {
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12)
  day.setDate(day.getDate() - (day.getDay() + 6) % 7)
  return keyOf(day)
}

export function shiftWeek(key: string, amount: number): string {
  const day = weekDate(key)
  day.setDate(day.getDate() + amount * 7)
  return keyOf(day)
}

export function weekDays(key: string): string[] {
  const first = weekDate(key)
  return Array.from({ length: 7 }, (_, i) => {
    const day = new Date(first)
    day.setDate(day.getDate() + i)
    return keyOf(day)
  })
}

export function initialWeek(): string {
  const now = new Date()
  return weekStart(now.getFullYear() < 2027 ? new Date(2027, 0, 1, 12) : now)
}

export function weekLabel(key: string): string {
  const days = weekDays(key)
  const first = weekDate(days[0])
  const last = weekDate(days[6])
  const start = first.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(first.getFullYear() !== last.getFullYear() ? { year: 'numeric' as const } : {}) })
  const end = last.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
  return start + ' – ' + end
}