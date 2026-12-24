import type { Goal } from './goals'
import type { LifeCategory } from './categoryData'
import type { Log } from './useHabits'
import type { FinanceData } from './financeData'
import type { JournalEntry } from './journalData'
import type { BucketItem } from './bucketData'

export function loadHabitHistory(): Log {
  try {
    const value: unknown = JSON.parse(localStorage.getItem('habitLog') ?? '{}')
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
    return Object.fromEntries(Object.entries(value).filter(([day, names]) =>
      /^\d{4}-\d{2}-\d{2}$/.test(day) && Array.isArray(names) && names.every((name) => typeof name === 'string')))
  } catch { return {} }
}

export function summarizeYear(
  year: number, goals: Goal[], categories: LifeCategory[], log: Log,
  finance: FinanceData, journal: JournalEntry[], bucket: BucketItem[],
) {
  const prefix = String(year) + '-'
  const dueGoals = goals.filter((g) => g.deadline?.startsWith(prefix))
  const reflections = journal.filter((e) => !e.archivedAt && e.date.startsWith(prefix))
  const habitDays = Object.entries(log).filter(([day, names]) => day.startsWith(prefix) && names.length > 0)
  const records = finance.records.filter((r) => r.date.startsWith(prefix))
  const savings = finance.savings.filter((s) => s.date.startsWith(prefix))
  const completedItems = bucket.filter((item) => item.completedDate?.startsWith(prefix))
  const totals = records.reduce((sum, r) => {
    if (r.type === 'Income') sum.income += r.amount
    if (r.type === 'Expense') sum.expenses += r.amount
    return sum
  }, { income: 0, expenses: 0 })
  const completed = dueGoals.filter((g) => g.done).length
  const categoryRows = categories.map((c) => {
    const inCategory = dueGoals.filter((g) => g.category === c.id)
    const done = inCategory.filter((g) => g.done).length
    return { ...c, total: inCategory.length, done, percent: inCategory.length ? Math.round(done / inCategory.length * 100) : 0 }
  })
  const unknown = dueGoals.filter((g) => !categories.some((c) => c.id === g.category))
  if (unknown.length) {
    const done = unknown.filter((g) => g.done).length
    categoryRows.push({ id: '', name: 'Uncategorised', description: '', color: '#718096',
      total: unknown.length, done, percent: Math.round(done / unknown.length * 100) })
  }
  const months = Array.from({ length: 12 }, (_, index) => {
    const key = prefix + String(index + 1).padStart(2, '0')
    return {
      key,
      goals: dueGoals.filter((g) => g.deadline.startsWith(key)).length,
      habitDays: habitDays.filter(([day]) => day.startsWith(key)).length,
      reflections: reflections.filter((e) => e.date.startsWith(key)).length,
    }
  })
  return {
    goals: { total: dueGoals.length, completed, percent: dueGoals.length ? Math.round(completed / dueGoals.length * 100) : 0 },
    habits: { days: habitDays.length, checks: habitDays.reduce((sum, [, names]) => sum + new Set(names).size, 0) },
    reflections: reflections.length, bucketCompleted: completedItems.length, categoryRows, months,
    finance: { ...totals, net: totals.income - totals.expenses, savings: savings.reduce((sum, s) => sum + s.amount, 0) },
  }
}
