import { dateKey, planId } from './monthlyPlannerData'

export const reflectionTypes = ['Daily', 'Weekly', 'Monthly', 'Yearly'] as const
export const moods = ['Very low', 'Low', 'Steady', 'Good', 'Great'] as const
export type ReflectionType = typeof reflectionTypes[number]
export type Mood = typeof moods[number] | ''
export type JournalEntry = {
  id: string
  date: string
  type: ReflectionType
  title: string
  mood: Mood
  wins: string
  lessons: string
  gratitude: string
  nextSteps: string
  notes: string
  updatedAt: string
  archivedAt: string | null
}

export const journalKey = 'reflectionJournal-2027'
export const draftKey = 'reflectionJournalDraft-2027'

export function newReflection(): JournalEntry {
  return {
    id: planId(), date: dateKey(new Date()), type: 'Daily', title: '', mood: '',
    wins: '', lessons: '', gratitude: '', nextSteps: '', notes: '',
    updatedAt: new Date().toISOString(), archivedAt: null,
  }
}

export function isJournalEntry(value: unknown): value is JournalEntry {
  if (!value || typeof value !== 'object') return false
  const e = value as Record<string, unknown>
  const strings = ['id', 'date', 'type', 'title', 'mood', 'wins', 'lessons', 'gratitude', 'nextSteps', 'notes', 'updatedAt']
  return strings.every((key) => typeof e[key] === 'string') &&
    /^\d{4}-\d{2}-\d{2}$/.test(e.date as string) &&
    reflectionTypes.some((type) => type === e.type) &&
    (e.mood === '' || moods.some((mood) => mood === e.mood)) &&
    (e.archivedAt === null || typeof e.archivedAt === 'string')
}

export function loadJournal(): { entries: JournalEntry[]; error: string } {
  try {
    const raw = localStorage.getItem(journalKey)
    if (raw === null) return { entries: [], error: '' }
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed) || !parsed.every(isJournalEntry)) throw new Error('Invalid journal')
    return { entries: parsed, error: '' }
  } catch {
    return { entries: [], error: 'The saved journal could not be read. Existing browser data has been left unchanged.' }
  }
}

export function hasReflection(entry: JournalEntry) {
  return [entry.wins, entry.lessons, entry.gratitude, entry.nextSteps, entry.notes].some((text) => text.trim().length > 0)
}

export function prepareReflection(entry: JournalEntry): JournalEntry {
  return {
    ...entry, title: entry.title.trim() || entry.type + ' reflection',
    wins: entry.wins.trim(), lessons: entry.lessons.trim(), gratitude: entry.gratitude.trim(),
    nextSteps: entry.nextSteps.trim(), notes: entry.notes.trim(), updatedAt: new Date().toISOString(),
  }
}
