import { useState, type FormEvent } from 'react'
import { priorities, timeframes, type Goal } from './goals'
import type { LifeCategory } from './categoryData'

const empty: Goal = {
  id: 0, title: '', description: '', category: 'education', timeframe: 'Yearly',
  priority: 'Medium', deadline: '2027-12-31', progress: 0, done: false,
}

type Props = { goal: Goal | null; categories: LifeCategory[]; initialCategory: string | null; onSave: (goal: Goal) => void; onCancel: () => void }

export default function GoalForm({ goal, categories, initialCategory, onSave, onCancel }: Props) {
  const [form, setForm] = useState<Goal>(goal ?? { ...empty, category: initialCategory ?? categories[0]?.id ?? 'education' })
  const set = <K extends keyof Goal>(key: K, value: Goal[K]) => setForm({ ...form, [key]: value })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!form.title.trim()) return
    onSave({ ...form, title: form.title.trim(), id: form.id || Date.now() })
  }

  const field =
    'mt-1 w-full rounded-lg border border-navy/10 bg-ivory px-3 py-2 text-navy outline-none focus:border-gold dark:border-white/10 dark:bg-navy dark:text-white'
  const label = 'block text-sm font-medium text-navy dark:text-white'

  return (
    <form onSubmit={submit} className="grid gap-4 rounded-2xl border border-gold/40 bg-white p-6 sm:grid-cols-2 dark:bg-white/5">
      <label className={`${label} sm:col-span-2`}>
        Goal
        <input required autoFocus maxLength={100} value={form.title} onChange={(e) => set('title', e.target.value)} className={field} />
      </label>
      <label className={`${label} sm:col-span-2`}>
        How will you know it is done?
        <textarea rows={2} maxLength={500} value={form.description} onChange={(e) => set('description', e.target.value)} className={field} />
      </label>
      <label className={label}>
        Category
        <select value={form.category} onChange={(e) => set('category', e.target.value as Goal['category'])} className={field}>
          {categories.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
        </select>
      </label>
      <label className={label}>
        Timeframe
        <select value={form.timeframe} onChange={(e) => set('timeframe', e.target.value as Goal['timeframe'])} className={field}>
          {timeframes.map((t) => <option key={t}>{t}</option>)}
        </select>
      </label>
      <label className={label}>
        Priority
        <select value={form.priority} onChange={(e) => set('priority', e.target.value as Goal['priority'])} className={field}>
          {priorities.map((p) => <option key={p}>{p}</option>)}
        </select>
      </label>
      <label className={label}>
        Deadline
        <input type="date" required value={form.deadline} onChange={(e) => set('deadline', e.target.value)} className={field} />
      </label>
      <div className="flex gap-2 sm:col-span-2">
        <button type="submit" className="cursor-pointer rounded-lg bg-emerald px-4 py-2 text-white">Save goal</button>
        <button type="button" onClick={onCancel} className="cursor-pointer rounded-lg px-4 py-2 text-muted dark:text-white/70">Cancel</button>
      </div>
    </form>
  )
}