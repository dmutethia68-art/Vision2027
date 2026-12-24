import { useState, type FormEvent } from 'react'
import { ArrowRight, Pencil, Plus, Trash2 } from 'lucide-react'
import type { Goal } from './goals'
import type { LifeCategory } from './categoryData'
import CategoryIcon from './CategoryIcon'

type Props = {
  categories: LifeCategory[]
  goals: Goal[]
  bucketCategoryIds: string[]
  initialCategory: string | null
  onChange: (categories: LifeCategory[]) => void
  onViewGoals: (id: string) => void
}

export default function LifeCategoriesPage({ categories, goals, bucketCategoryIds, initialCategory, onChange, onViewGoals }: Props) {
  const [selected, setSelected] = useState<string | null>(initialCategory)
  const [editing, setEditing] = useState<LifeCategory | null>(null)
  const [error, setError] = useState('')
  const [deleting, setDeleting] = useState<string | null>(null)
  const field = 'mt-1 w-full rounded-lg border border-navy/10 bg-ivory px-3 py-2 text-navy dark:border-white/10 dark:bg-navy dark:text-white'

  const save = (e: FormEvent) => {
    e.preventDefault()
    if (!editing || !editing.name.trim()) return
    const name = editing.name.trim()
    if (categories.some((c) => c.id !== editing.id && c.name.toLowerCase() === name.toLowerCase())) {
      setError('A category with this name already exists.')
      return
    }
    const updated = { ...editing, name, description: editing.description.trim(), id: editing.id || 'custom-' + Date.now() }
    onChange(editing.id ? categories.map((c) => c.id === editing.id ? updated : c) : [...categories, updated])
    setSelected(updated.id)
    setEditing(null)
    setError('')
  }

  const startEdit = (category: LifeCategory) => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
    setEditing(category)
    setError('')
    setDeleting(null)
  }

  const remove = (id: string) => {
    if (categories.length <= 1 || goals.some((g) => g.category === id) || bucketCategoryIds.includes(id)) return
    if (deleting !== id) { setDeleting(id); return }
    onChange(categories.filter((c) => c.id !== id))
    if (selected === id) setSelected(null)
    if (editing?.id === id) setEditing(null)
    setDeleting(null)
  }

  return (
    <div className="space-y-6">
      <div className="section-intro flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-4xl font-bold text-navy dark:text-white">Life Categories</h1>
          <p className="mt-2 text-muted dark:text-white/60">Organise your goals around the areas of life that matter to you.</p>
        </div>
        <button onClick={() => startEdit({ id: '', name: '', description: '', color: '#23836B' })}
          className="flex cursor-pointer items-center gap-1 rounded-lg bg-emerald px-4 py-2 text-white"><Plus size={16} /> Add category</button>
      </div>
      {editing && (
        <form onSubmit={save} className="grid gap-4 rounded-2xl border border-gold/40 bg-white p-6 dark:bg-white/5">
          <h2 className="font-heading text-2xl font-bold text-navy dark:text-white">{editing.id ? 'Edit category' : 'New category'}</h2>
          <label className="text-sm text-navy dark:text-white">Category name
            <input required maxLength={60} value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} className={field} />
          </label>
          <label className="text-sm text-navy dark:text-white">Description
            <textarea maxLength={200} value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} className={field} rows={2} />
          </label>
          <label className="text-sm text-navy dark:text-white">Card colour
            <input type="color" value={editing.color} onChange={(e) => setEditing({ ...editing, color: e.target.value })} className="mt-1 block h-9 w-16 cursor-pointer" />
          </label>
          {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
          <div className="flex gap-3">
            <button type="submit" className="cursor-pointer rounded-lg bg-emerald px-4 py-2 text-white">Save category</button>
            <button type="button" onClick={() => setEditing(null)} className="cursor-pointer px-4 py-2 text-muted dark:text-white/70">Cancel</button>
          </div>
        </form>
      )}
      <div className="grid gap-4 lg:grid-cols-2">
        {categories.map((c) => {
          const inCategory = goals.filter((g) => g.category === c.id)
          const done = inCategory.filter((g) => g.done).length
          const percent = inCategory.length ? Math.round(done / inCategory.length * 100) : 0
          const expanded = selected === c.id
          return (
            <article key={c.id} data-visual={c.id} className="category-page-card rounded-2xl border border-navy/10 border-t-4 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-white/5" style={{ borderTopColor: c.color }}>
              <div className="category-cover category-page-cover" aria-hidden="true" />
              <CategoryIcon id={c.id} color={c.color} />
              <h2 className="mt-3 font-heading text-2xl font-bold text-navy dark:text-white">{c.name}</h2>
              <p className="mt-1 text-sm text-muted dark:text-white/60">{c.description}</p>
              <div className="mt-4 flex justify-between text-sm text-muted dark:text-white/60">
                <span>{done} of {inCategory.length} goals completed</span><span>{percent}%</span>
              </div>
              <div role="progressbar" aria-label={c.name + ' progress'} aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}
                className="mt-2 h-2 overflow-hidden rounded-full bg-navy/10 dark:bg-white/10">
                <div className="h-full rounded-full" style={{ backgroundColor: c.color, width: percent + '%' }} />
              </div>
              <button onClick={() => setSelected(expanded ? null : c.id)} aria-expanded={expanded}
                className="mt-4 cursor-pointer text-sm font-medium text-navy hover:underline dark:text-white">
                {expanded ? 'Hide goals' : 'Show goals'}
              </button>
              {expanded && (
                <div className="mt-3 space-y-2">
                  {inCategory.length ? <ul className="list-disc space-y-1 pl-5 text-sm text-navy dark:text-white">
                    {inCategory.map((g) => <li key={g.id}>{g.title} {g.done ? '· Completed' : '· ' + g.progress + '%'}</li>)}
                  </ul> : <p className="text-sm text-muted dark:text-white/60">No goals in this category yet.</p>}
                  <button onClick={() => onViewGoals(c.id)} className="flex cursor-pointer items-center gap-1 text-sm text-emerald hover:underline">
                    Manage goals <ArrowRight size={14} />
                  </button>
                </div>
              )}
              <div className="mt-4 flex flex-wrap gap-4">
                <button onClick={() => startEdit(c)} className="flex cursor-pointer items-center gap-1 text-sm text-navy hover:underline dark:text-white"><Pencil size={14} /> Edit</button>
                <button onClick={() => remove(c.id)} disabled={inCategory.length > 0 || bucketCategoryIds.includes(c.id) || categories.length <= 1}
                  title={inCategory.length || bucketCategoryIds.includes(c.id) ? 'Move this category’s goals and bucket list items before deleting it' : undefined}
                  className="flex cursor-pointer items-center gap-1 text-sm text-red-500 disabled:cursor-not-allowed disabled:opacity-40">
                  <Trash2 size={14} /> {deleting === c.id ? 'Confirm delete' : 'Delete'}
                </button>
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}