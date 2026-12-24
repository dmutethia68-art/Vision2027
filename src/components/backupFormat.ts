import type { BoardItem, BoardSection } from './visionBoardData'
import type { VisionBoard } from './visionBoardData'
import { isJournalEntry } from './journalData'

export type EncodedImage = { mime: string; base64: string }
export type BackupBoardItem = Omit<BoardItem, 'image'> & { image?: EncodedImage }
export type Backup = {
  format: 'vision-2027-backup'
  version: 1
  exportedAt: string
  local: Record<string, string>
  board: { sections: BoardSection[]; items: BackupBoardItem[] }
}

export const maxBackupBytes = 150 * 1024 * 1024
const textKeys = new Set(['theme', 'visionWord', 'visionStatement'])
const fixedKeys = new Set([
  'goals', 'lifeCategories', 'habits', 'archivedHabits', 'habitLog', 'monthlyPlans-2027',
  'weeklyPlans-2027', 'financialGoals-2027', 'bucketList-2027', 'reflectionJournal-2027',
  'reflectionJournalDraft-2027', 'myQuotes', 'favouriteQuotes', ...textKeys,
])
export function isPlannerKey(key: string) {
  return fixedKeys.has(key) || /^(dailyPlan|priorities)-\d{4}-\d{2}-\d{2}$/.test(key)
}

type Rule = (value: unknown) => boolean
const object: Rule = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v)
const str: Rule = (v) => typeof v === 'string'
const num: Rule = (v) => typeof v === 'number' && Number.isFinite(v)
const bool: Rule = (v) => typeof v === 'boolean'
const oneOf = (...values: unknown[]): Rule => (v) => values.includes(v)
const arrayOf = (rule: Rule): Rule => (v) => Array.isArray(v) && v.every(rule)
const shape = (fields: Record<string, Rule>): Rule => (v) =>
  object(v) && Object.entries(fields).every(([key, rule]) => rule((v as Record<string, unknown>)[key]))
const valuesOf = (rule: Rule): Rule => (v) => object(v) && Object.values(v as object).every(rule)
const planItem = shape({ id: str, title: str, done: bool })
const calendarEntry = shape({ id: str, title: str, date: str, time: str, kind: oneOf('Event', 'Deadline'), notes: str })
const month = shape({ goals: arrayOf(planItem), priorities: arrayOf(planItem), entries: arrayOf(calendarEntry), reflection: str })
const week = shape({ goals: arrayOf(planItem), priorities: arrayOf(planItem), review: shape({ wins: str, lessons: str, next: str }) })
const day = shape({ todos: arrayOf(planItem), schedule: arrayOf(shape({ id: str, title: str, start: str, end: str })),
  gratitude: str, affirmation: str, notes: str })
const priority = shape({ id: num, title: str, priority: oneOf('High', 'Medium', 'Low'), done: bool })
const financeFields = shape({
  currency: oneOf('USD', 'KES', 'EUR', 'GBP', 'UGX', 'TZS', 'ZAR', 'NGN', 'INR', 'CAD', 'AUD'),
  records: arrayOf(shape({ id: str, date: str, type: oneOf('Income', 'Expense'), title: str, category: str, amount: num })),
  goals: arrayOf(shape({ id: str, name: str, target: num, deadline: str })),
  savings: arrayOf(shape({ id: str, goalId: str, date: str, amount: num, note: str })),
  trades: arrayOf(shape({ id: str, date: str, strategy: str, market: str, session: str, pnl: num, rr: str, timeframe: str, execution: str })),
})
const finance: Rule = (value) => financeFields(value) &&
  (!('displayCurrency' in (value as Record<string, unknown>)) ||
    oneOf('USD', 'KES', 'EUR', 'GBP', 'UGX', 'TZS', 'ZAR', 'NGN', 'INR', 'CAD', 'AUD')((value as Record<string, unknown>).displayCurrency))

function validLocalValue(key: string, raw: string): boolean {
  if (textKeys.has(key)) return key !== 'theme' || raw === 'dark' || raw === 'light'
  let value: unknown
  try { value = JSON.parse(raw) } catch { return false }
  switch (key) {
    case 'goals': return arrayOf(shape({ id: num, title: str, description: str, category: str,
      timeframe: oneOf('Short-term', 'Monthly', 'Quarterly', 'Yearly'), priority: oneOf('High', 'Medium', 'Low'),
      deadline: str, progress: num, done: bool }))(value)
    case 'lifeCategories': return arrayOf(shape({ id: str, name: str, description: str, color: str }))(value)
    case 'habits': case 'archivedHabits': case 'myQuotes': case 'favouriteQuotes': return arrayOf(str)(value)
    case 'habitLog': return valuesOf(arrayOf(str))(value)
    case 'monthlyPlans-2027': return valuesOf(month)(value)
    case 'weeklyPlans-2027': return valuesOf(week)(value)
    case 'financialGoals-2027': return finance(value)
    case 'bucketList-2027': return arrayOf(shape({ id: str, title: str, categoryId: (v) => v === null || str(v),
      targetDate: str, completedDate: (v) => v === null || str(v), notes: str, createdAt: str }))(value)
    case 'reflectionJournal-2027': return arrayOf(isJournalEntry)(value)
    case 'reflectionJournalDraft-2027': return isJournalEntry(value)
    default: return key.startsWith('dailyPlan-') ? day(value) : key.startsWith('priorities-') && arrayOf(priority)(value)
  }
}

function validImage(v: unknown): v is EncodedImage {
  if (!object(v)) return false
  const image = v as EncodedImage
  return typeof image.mime === 'string' && image.mime.startsWith('image/') && typeof image.base64 === 'string' &&
    image.base64.length % 4 === 0 && /^[A-Za-z0-9+/]*={0,2}$/.test(image.base64)
}

export function validateBackup(value: unknown): Backup {
  if (!object(value)) throw new Error('This file is not a planner backup.')
  const b = value as Backup
  if (b.format !== 'vision-2027-backup' || b.version !== 1 || typeof b.exportedAt !== 'string' ||
      !Number.isFinite(Date.parse(b.exportedAt)) || !object(b.local) || !object(b.board)) {
    throw new Error('This file is not a supported planner backup.')
  }
  for (const [key, raw] of Object.entries(b.local)) {
    if (!isPlannerKey(key) || typeof raw !== 'string' || !validLocalValue(key, raw)) {
      throw new Error('The backup contains an invalid planner section: ' + key)
    }
  }
  const { sections, items } = b.board
  if (!Array.isArray(sections) || !sections.length || !sections.every(shape({ id: str, name: str })) ||
      !Array.isArray(items) || !items.every(shape({ id: str, sectionId: str, kind: oneOf('image', 'text', 'quote'), text: str }))) {
    throw new Error('The vision board in this backup is invalid.')
  }
  const sectionIds = new Set(sections.map((s) => s.id))
  if (sectionIds.size !== sections.length || new Set(items.map((i) => i.id)).size !== items.length ||
      items.some((i) => !sectionIds.has(i.sectionId) || (i.kind === 'image' && !validImage(i.image)) ||
        (i.image !== undefined && !validImage(i.image)) || (i.imageName !== undefined && typeof i.imageName !== 'string'))) {
    throw new Error('The vision board contains an invalid card or section.')
  }
  return b
}

async function encodeImage(blob: Blob): Promise<EncodedImage> {
  const bytes = new Uint8Array(await blob.arrayBuffer())
  let binary = ''
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192))
  return { mime: blob.type || 'image/png', base64: btoa(binary) }
}

export async function encodeBoard(board: VisionBoard): Promise<Backup['board']> {
  const items = await Promise.all(board.items.map(async ({ image, ...item }) =>
    image ? { ...item, image: await encodeImage(image) } : item))
  return { sections: board.sections, items }
}

export function decodeBoard(board: Backup['board']): VisionBoard {
  return {
    sections: board.sections,
    items: board.items.map(({ image, ...item }) => {
      if (!image) return item
      const binary = atob(image.base64)
      const bytes = new Uint8Array(binary.length)
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
      return { ...item, image: new Blob([bytes], { type: image.mime }) }
    }),
  }
}

export function backupSummary(backup: Backup) {
  const count = (key: string) => {
    try { const value: unknown = JSON.parse(backup.local[key] ?? '[]'); return Array.isArray(value) ? value.length : 0 }
    catch { return 0 }
  }
  const keys = Object.keys(backup.local)
  return {
    goals: count('goals'), reflections: count('reflectionJournal-2027'), habits: count('habits'),
    bucket: count('bucketList-2027'), board: backup.board.items.length,
    plannerPeriods: keys.filter((k) => /^(dailyPlan-|priorities-|monthlyPlans-|weeklyPlans-)/.test(k)).length,
    financial: Boolean(backup.local['financialGoals-2027']),
  }
}
