import { dateKey, planId } from './monthlyPlannerData'

export type BucketItem = {
  id: string
  title: string
  categoryId: string | null
  targetDate: string
  completedDate: string | null
  notes: string
  createdAt: string
}

export function newBucketItem(): BucketItem {
  return { id: planId(), title: '', categoryId: null, targetDate: '', completedDate: null, notes: '', createdAt: dateKey(new Date()) }
}

export function loadBucketItems(): BucketItem[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem('bucketList-2027') ?? '[]')
    return Array.isArray(saved) ? saved as BucketItem[] : []
  } catch { return [] }
}

export function saveBucketItems(items: BucketItem[]) {
  localStorage.setItem('bucketList-2027', JSON.stringify(items))
}

export function toggleBucketItem(item: BucketItem, today = dateKey(new Date())): BucketItem {
  return { ...item, completedDate: item.completedDate ? null : today }
}

export function bucketProgress(items: BucketItem[]) {
  const completed = items.filter((item) => Boolean(item.completedDate)).length
  return { completed, remaining: items.length - completed, percent: items.length ? Math.round(completed / items.length * 100) : 0 }
}