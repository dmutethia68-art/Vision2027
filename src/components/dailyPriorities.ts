import { useEffect, useState, type Dispatch, type SetStateAction } from 'react'

export const priorityLevels = ['High', 'Medium', 'Low'] as const
export type DailyPriority = { id: number; title: string; priority: (typeof priorityLevels)[number]; done: boolean }

function loadPriorities(date: string): DailyPriority[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem('priorities-' + date) ?? '[]')
    return Array.isArray(saved) ? saved as DailyPriority[] : []
  } catch { return [] }
}

// Mount a fresh instance when the selected date changes.
export function useDailyPriorities(date: string): [DailyPriority[], Dispatch<SetStateAction<DailyPriority[]>>] {
  const [tasks, setTasks] = useState(() => loadPriorities(date))
  useEffect(() => { localStorage.setItem('priorities-' + date, JSON.stringify(tasks)) }, [date, tasks])
  return [tasks, setTasks]
}