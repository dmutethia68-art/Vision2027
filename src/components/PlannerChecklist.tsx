import { useState, type FormEvent } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { planId, type PlanItem } from './monthlyPlannerData'

const field = 'mt-1 w-full rounded-lg border border-navy/15 bg-ivory px-3 py-2 text-navy dark:border-white/15 dark:bg-navy dark:text-white'
const primary = 'inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-emerald px-4 py-2 text-sm font-medium text-white'
const secondary = 'inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-navy/15 px-3 py-2 text-sm font-medium text-navy hover:border-gold dark:border-white/20 dark:text-white'
const panel = 'rounded-2xl border border-navy/10 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-white/5 sm:p-6'
const heading = 'font-heading text-2xl font-bold text-navy dark:text-white'
export default function PlannerChecklist({ title, items, onChange, placeholder }: { title: string; items: PlanItem[]; onChange: (items: PlanItem[]) => void; placeholder?: string }) {
  const [input, setInput] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const [editText, setEditText] = useState('')
  const [deleting, setDeleting] = useState<string | null>(null)
  const add = (e: FormEvent) => {
    e.preventDefault()
    if (!input.trim()) return
    onChange([...items, { id: planId(), title: input.trim(), done: false }])
    setInput('')
  }
  const saveEdit = (e: FormEvent) => {
    e.preventDefault()
    if (!editText.trim()) return
    onChange(items.map((i) => i.id === editing ? { ...i, title: editText.trim() } : i))
    setEditing(null)
  }
  return (
    <section className={panel}>
      <h2 className={heading}>{title}</h2>
      <p className="mt-1 text-sm text-muted dark:text-white/60">{items.filter((i) => i.done).length} of {items.length} completed</p>
      <ul className="mt-4 space-y-2">
        {items.map((item) => (
          <li key={item.id} className="rounded-xl bg-ivory p-3 dark:bg-white/5">
            {editing === item.id ? (
              <form onSubmit={saveEdit} className="flex flex-wrap gap-2">
                <input aria-label="Edit item" required maxLength={120} value={editText} onChange={(e) => setEditText(e.target.value)} className={field + ' mt-0 min-w-0 flex-1'} />
                <button className={primary}>Save</button>
                <button type="button" onClick={() => setEditing(null)} className={secondary}>Cancel</button>
              </form>
            ) : (
              <div className="flex items-center gap-2">
                <input type="checkbox" checked={item.done} aria-label={'Complete ' + item.title}
                  onChange={() => onChange(items.map((i) => i.id === item.id ? { ...i, done: !i.done } : i))}
                  className="h-5 w-5 shrink-0 accent-emerald" />
                <span className={'min-w-0 flex-1 break-words text-sm ' + (item.done ? 'text-muted line-through' : 'text-navy dark:text-white')}>{item.title}</span>
                <button aria-label={'Edit ' + item.title} onClick={() => { setEditing(item.id); setEditText(item.title); setDeleting(null) }} className="cursor-pointer p-1 text-muted dark:text-white/70"><Pencil size={15} /></button>
                <button aria-label={'Remove ' + item.title} onClick={() => {
                  if (deleting === item.id) { onChange(items.filter((i) => i.id !== item.id)); setDeleting(null) }
                  else setDeleting(item.id)
                }} className="cursor-pointer p-1 text-red-500">{deleting === item.id ? 'Confirm' : <Trash2 size={15} />}</button>
              </div>
            )}
          </li>
        ))}
      </ul>
      <form onSubmit={add} className="mt-4 flex gap-2">
        <input value={input} onChange={(e) => setInput(e.target.value)} maxLength={120} required
          aria-label={'Add to ' + title} placeholder={placeholder ?? (title.toLowerCase().includes('goals') ? 'Add a goal' : 'Add a priority')}
          className={field + ' mt-0 min-w-0 flex-1'} />
        <button className={primary}><Plus size={16} /> Add</button>
      </form>
    </section>
  )
}

