import { useEffect, useState } from 'react'
import { dateKey } from './monthlyPlannerData'

export type Log = Record<string, string[]>

export function dayKey(daysAgo = 0) {
  const d = new Date()
  d.setDate(d.getDate() - daysAgo)
  return dateKey(d)
}

function load<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null') ?? fallback
  } catch { return fallback }
}

export function useHabits() {
  const [habits, setHabits] = useState<string[]>(() => load('habits', ['Read 10 pages', 'Exercise', 'Prayer and devotion']))
  const [archivedHabits, setArchivedHabits] = useState<string[]>(() => load('archivedHabits', []))
  const [log, setLog] = useState<Log>(() => load('habitLog', {}))
  const [storageError, setStorageError] = useState('')

  useEffect(() => {
    try {
      localStorage.setItem('habits', JSON.stringify(habits))
      localStorage.setItem('archivedHabits', JSON.stringify(archivedHabits))
      localStorage.setItem('habitLog', JSON.stringify(log))
      setStorageError('')
    } catch { setStorageError('Habit changes could not be saved in this browser. Check available storage.') }
  }, [habits, archivedHabits, log])

  const exists = (name: string, except = '') => [...habits, ...archivedHabits]
    .some((h) => h !== except && h.toLowerCase() === name.toLowerCase())

  const addHabit = (value: string) => {
    const name = value.trim()
    if (!name || exists(name)) return false
    setHabits((previous) => [...previous, name])
    return true
  }

  const renameHabit = (oldName: string, value: string) => {
    const name = value.trim()
    if (!name || !habits.includes(oldName) || exists(name, oldName)) return false
    if (name === oldName) return true
    setHabits((previous) => previous.map((h) => h === oldName ? name : h))
    setLog((previous) => Object.fromEntries(Object.entries(previous).map(([day, names]) =>
      [day, [...new Set(names.map((h) => h === oldName ? name : h))]])))
    return true
  }

  const archiveHabit = (name: string) => {
    if (!habits.includes(name)) return
    setHabits((previous) => previous.filter((h) => h !== name))
    setArchivedHabits((previous) => previous.includes(name) ? previous : [...previous, name])
  }
  const restoreHabit = (name: string) => {
    if (!archivedHabits.includes(name) || habits.some((h) => h.toLowerCase() === name.toLowerCase())) return
    setArchivedHabits((previous) => previous.filter((h) => h !== name))
    setHabits((previous) => [...previous, name])
  }

  const toggleFor = (name: string, key: string) => {
    if (!habits.includes(name) || key > dayKey()) return
    setLog((previous) => {
      const day = previous[key] ?? []
      return { ...previous, [key]: day.includes(name) ? day.filter((h) => h !== name) : [...day, name] }
    })
  }
  const toggle = (name: string) => toggleFor(name, dayKey())
  const hasCheck = (key: string) => habits.some((h) => log[key]?.includes(h))
  let streak = 0
  for (let i = hasCheck(dayKey()) ? 0 : 1; hasCheck(dayKey(i)); i++) streak++

  return { habits, archivedHabits, log, toggle, toggleFor, addHabit, renameHabit, archiveHabit, restoreHabit, streak, storageError }
}