export type PlanItem = { id: string; title: string; done: boolean }
export type CalendarEntry = {
  id: string
  title: string
  date: string
  time: string
  kind: 'Event' | 'Deadline'
  notes: string
}
export type MonthPlan = {
  goals: PlanItem[]
  priorities: PlanItem[]
  entries: CalendarEntry[]
  reflection: string
}
export type MonthlyPlans = Record<string, MonthPlan>

const storageKey = 'monthlyPlans-2027'

export function emptyMonth(): MonthPlan {
  return { goals: [], priorities: [], entries: [], reflection: '' }
}

export function loadMonthlyPlans(): MonthlyPlans {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '{}')
    return saved && typeof saved === 'object' && !Array.isArray(saved) ? saved as MonthlyPlans : {}
  } catch { return {} }
}

export function saveMonthlyPlans(plans: MonthlyPlans) {
  localStorage.setItem(storageKey, JSON.stringify(plans))
}

export function planId() {
  return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2)
}

export function dateKey(date: Date): string {
  return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0')
}

export function monthKey(date: Date): string { return dateKey(date).slice(0, 7) }

export function initialMonth(): string {
  const now = new Date()
  return now.getFullYear() < 2027 ? '2027-01' : monthKey(now)
}

export function monthDate(key: string): Date {
  const [year, month] = key.split('-').map(Number)
  return new Date(year, month - 1, 1, 12)
}

export function shiftMonth(key: string, amount: number): string {
  const date = monthDate(key)
  date.setMonth(date.getMonth() + amount)
  return monthKey(date)
}

export function calendarDays(key: string): { date: string; day: number; inMonth: boolean }[] {
  const first = monthDate(key)
  const offset = (first.getDay() + 6) % 7
  const lastDay = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()
  const count = Math.ceil((offset + lastDay) / 7) * 7
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(first.getFullYear(), first.getMonth(), index - offset + 1, 12)
    return { date: dateKey(date), day: date.getDate(), inMonth: monthKey(date) === key }
  })
}

export function formatDay(key: string): string {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year, month - 1, day, 12).toLocaleDateString('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  })
}