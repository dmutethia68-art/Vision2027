export const timeframes = ['Short-term', 'Monthly', 'Quarterly', 'Yearly'] as const
export const priorities = ['High', 'Medium', 'Low'] as const

export type Goal = {
  id: number
  title: string
  description: string
  category: string
  timeframe: (typeof timeframes)[number]
  priority: (typeof priorities)[number]
  deadline: string
  progress: number
  done: boolean
}

export function loadGoals(): Goal[] {
  try {
    const saved = JSON.parse(localStorage.getItem('goals') ?? '[]')
    return Array.isArray(saved) ? saved : []
  } catch {
    return []
  }
}