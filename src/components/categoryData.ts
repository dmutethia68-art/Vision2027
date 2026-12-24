export type LifeCategory = {
  id: string
  name: string
  description: string
  color: string
}

export const defaultCategories: LifeCategory[] = [
  { id: 'education', name: 'Education & Career', description: 'Studies, skills and milestones.', color: '#3B6EA8' },
  { id: 'money', name: 'Business & Money', description: 'Savings, income and projects.', color: '#A8853F' },
  { id: 'faith', name: 'Faith & Spirituality', description: 'Scripture, prayer and growth.', color: '#7A5C99' },
  { id: 'health', name: 'Health & Nutrition', description: 'Exercise, nourishment and wellness.', color: '#23836B' },
  { id: 'relationships', name: 'Relationships', description: 'Family, friendships and mentors.', color: '#B5655A' },
  { id: 'personal', name: 'Personal Development', description: 'Books, confidence and discipline.', color: '#4F7F87' },
]

export function loadCategories(): LifeCategory[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem('lifeCategories') ?? 'null')
    if (Array.isArray(saved) && saved.length && saved.every((c) =>
      c && typeof c.id === 'string' && typeof c.name === 'string' &&
      typeof c.description === 'string' && typeof c.color === 'string'
    )) return saved as LifeCategory[]
  } catch {
    // Use the original categories if saved data cannot be read.
  }
  return defaultCategories
}