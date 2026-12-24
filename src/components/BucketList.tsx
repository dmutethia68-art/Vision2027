import { useState, type Dispatch, type FormEvent, type SetStateAction } from 'react'
import { Check, ListChecks, Pencil, Plus, Sparkles, Trash2 } from 'lucide-react'
import type { LifeCategory } from './categoryData'
import { bucketProgress, newBucketItem, toggleBucketItem, type BucketItem } from './bucketData'
import { dateKey, formatDay } from './monthlyPlannerData'
import { useLocalToday } from './useLocalToday'

const panel = 'rounded-2xl border border-navy/10 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-white/5 sm:p-6'
const heading = 'font-heading text-2xl font-bold text-navy dark:text-white'
const field = 'mt-1 w-full rounded-lg border border-navy/15 bg-ivory px-3 py-2 text-navy dark:border-white/15 dark:bg-navy dark:text-white'
const primary = 'inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-emerald px-4 py-2 text-sm font-medium text-white'
const secondary = 'inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-navy/15 px-3 py-2 text-sm font-medium text-navy hover:border-gold dark:border-white/20 dark:text-white'
const muted = 'text-sm text-muted dark:text-white/60'

function BucketForm({ item, categories, onSave, onCancel }: {
  item: BucketItem | null; categories: LifeCategory[]; onSave: (item: BucketItem) => void; onCancel: () => void
}) {
  const today = dateKey(useLocalToday())
  const [draft, setDraft] = useState<BucketItem>(() => item ?? newBucketItem())
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!draft.title.trim()) return
    onSave({ ...draft, title: draft.title.trim(), notes: draft.notes.trim() })
  }
  return (
    <form onSubmit={submit} className={panel + ' space-y-4'}>
      <h2 className={heading}>{item ? 'Edit bucket list item' : 'Add an experience'}</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium text-navy dark:text-white sm:col-span-2">Experience or ambition
          <input required autoFocus maxLength={120} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} className={field} />
        </label>
        <label className="text-sm font-medium text-navy dark:text-white">Life category
          <select value={draft.categoryId ?? ''} onChange={(e) => setDraft({ ...draft, categoryId: e.target.value || null })} className={field}>
            <option value="">Uncategorised</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label className="text-sm font-medium text-navy dark:text-white">Target date (optional)
          <input type="date" value={draft.targetDate} onChange={(e) => setDraft({ ...draft, targetDate: e.target.value })} className={field} />
        </label>
        {draft.completedDate && <label className="text-sm font-medium text-navy dark:text-white">Completed on
          <input type="date" required value={draft.completedDate} max={today}
            onChange={(e) => setDraft({ ...draft, completedDate: e.target.value })} className={field} />
        </label>}
        <label className="text-sm font-medium text-navy dark:text-white sm:col-span-2">Notes (optional)
          <textarea rows={3} maxLength={1000} value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} className={field} />
        </label>
      </div>
      <div className="flex gap-2"><button className={primary}>Save item</button><button type="button" onClick={onCancel} className={secondary}>Cancel</button></div>
    </form>
  )
}

function BucketCard({ item, category, onToggle, onEdit, onRemove }: {
  item: BucketItem; category?: LifeCategory; onToggle: () => void; onEdit: () => void; onRemove: () => void
}) {
  const [confirm, setConfirm] = useState(false)
  return (
    <article className={panel + ' flex flex-col'}>
      <div className="flex items-start gap-3">
        <input type="checkbox" checked={Boolean(item.completedDate)} onChange={onToggle}
          aria-label={'Complete ' + item.title} className="mt-1 h-5 w-5 shrink-0 accent-emerald" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium uppercase tracking-wider" style={{ color: category?.color }}>
            {category?.name ?? 'Uncategorised'}
          </p>
          <h3 className={'mt-1 break-words font-heading text-xl font-bold text-navy dark:text-white ' + (item.completedDate ? 'line-through opacity-65' : '')}>{item.title}</h3>
        </div>
        {item.completedDate && <Check size={19} className="shrink-0 text-emerald" aria-label="Completed" />}
      </div>
      {item.notes && <p className="mt-3 whitespace-pre-wrap break-words text-sm text-muted dark:text-white/70">{item.notes}</p>}
      {item.targetDate && <p className={muted + ' mt-3'}>Target · {formatDay(item.targetDate)}</p>}
      {item.completedDate && <p className="mt-1 text-sm text-emerald dark:text-gold">Completed · {formatDay(item.completedDate)}</p>}
      <div className="mt-auto flex flex-wrap gap-2 pt-4">
        <button onClick={onEdit} className={secondary}><Pencil size={15} /> Edit</button>
        {confirm ? <>
          <button onClick={onRemove} className="cursor-pointer text-sm font-medium text-red-500">Confirm remove</button>
          <button onClick={() => setConfirm(false)} className={secondary}>Cancel</button>
        </> : <button onClick={() => setConfirm(true)} className={secondary}><Trash2 size={15} /> Remove</button>}
      </div>
    </article>
  )
}

export default function BucketList({ items, setItems, categories, storageError }: {
  items: BucketItem[]; setItems: Dispatch<SetStateAction<BucketItem[]>>; categories: LifeCategory[]; storageError: string
}) {
  const [editor, setEditor] = useState<BucketItem | 'new' | null>(null)
  const [status, setStatus] = useState<'All' | 'Remaining' | 'Completed'>('All')
  const [category, setCategory] = useState('all')
  const [sort, setSort] = useState<'Newest' | 'Target date' | 'Name'>('Newest')
  const progress = bucketProgress(items)
  const shown = items.filter((item) =>
    (status === 'All' || (status === 'Completed' ? Boolean(item.completedDate) : !item.completedDate)) &&
    (category === 'all' || (category === 'none' ? !item.categoryId : item.categoryId === category))
  ).sort((a, b) => sort === 'Name' ? a.title.localeCompare(b.title)
    : sort === 'Target date' ? (a.targetDate || '9999').localeCompare(b.targetDate || '9999')
      : b.createdAt.localeCompare(a.createdAt))
  const open = (item: BucketItem | 'new') => { setEditor(item); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const save = (item: BucketItem) => {
    setItems((previous) => previous.some((i) => i.id === item.id)
      ? previous.map((i) => i.id === item.id ? item : i) : [item, ...previous])
    setEditor(null)
    setStatus('All')
    setCategory('all')
  }

  return (
    <div className="space-y-6">
      <header className="rounded-3xl bg-navy p-6 text-white sm:p-9">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold">Personal growth</p>
        <h1 className="mt-2 font-heading text-4xl font-bold sm:text-5xl">My Bucket List</h1>
        <p className="mt-2 text-sm text-white/75">Keep track of the experiences and ambitions you want to complete.</p>
      </header>
      {storageError && <p role="alert" className="rounded-lg bg-red-500/10 p-3 text-sm text-red-500">{storageError}</p>}
      <section className={panel}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className={heading + ' flex items-center gap-2'}><Sparkles size={20} className="text-gold" /> Your progress</h2>
          <button onClick={() => open('new')} className={primary}><Plus size={16} /> Add item</button>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-3">
          {[
            ['Completed', progress.completed], ['Remaining', progress.remaining], ['Total', items.length],
          ].map(([label, value]) => <div key={label} className="rounded-xl bg-ivory p-3 dark:bg-white/5">
            <p className="font-heading text-2xl font-bold text-navy dark:text-white">{value}</p>
            <p className="text-xs text-muted dark:text-white/60">{label}</p>
          </div>)}
        </div>
        <div className="mt-4 flex justify-between text-sm text-muted dark:text-white/60"><span>Completion</span><span>{progress.percent}%</span></div>
        <div role="progressbar" aria-label="Bucket list completion" aria-valuenow={progress.percent} aria-valuemin={0} aria-valuemax={100}
          className="mt-2 h-3 overflow-hidden rounded-full bg-navy/10 dark:bg-white/10">
          <div className="h-full rounded-full bg-emerald transition-all" style={{ width: progress.percent + '%' }} />
        </div>
      </section>
      {editor && <BucketForm key={editor === 'new' ? 'new' : editor.id} item={editor === 'new' ? null : editor}
        categories={categories} onSave={save} onCancel={() => setEditor(null)} />}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className={heading + ' flex items-center gap-2'}><ListChecks size={20} className="text-gold" /> Experiences</h2>
          <div className="flex flex-wrap gap-2">
            <label className="text-xs text-muted dark:text-white/60">Category
              <select value={category} onChange={(e) => setCategory(e.target.value)} className={field + ' block'}>
                <option value="all">All categories</option><option value="none">Uncategorised</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
            <label className="text-xs text-muted dark:text-white/60">Sort
              <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className={field + ' block'}>
                <option>Newest</option><option>Target date</option><option>Name</option>
              </select>
            </label>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {(['All', 'Remaining', 'Completed'] as const).map((s) => <button key={s} onClick={() => setStatus(s)} aria-pressed={status === s}
            className={status === s ? primary : secondary}>{s}</button>)}
        </div>
        {!shown.length && <p className={muted}>{items.length ? 'No items match these filters.' : 'Your list is empty. Add your first experience to begin.'}</p>}
        <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
          {shown.map((item) => <BucketCard key={item.id} item={item} category={categories.find((c) => c.id === item.categoryId)}
            onToggle={() => setItems((previous) => previous.map((i) => i.id === item.id ? toggleBucketItem(i) : i))}
            onEdit={() => open(item)} onRemove={() => {
              setItems((previous) => previous.filter((i) => i.id !== item.id))
              if (editor && editor !== 'new' && editor.id === item.id) setEditor(null)
            }} />)}
        </div>
      </section>
      <p role="status" className="text-xs text-muted dark:text-white/60">{storageError ? 'Not saved' : 'Changes save automatically in this browser'}</p>
    </div>
  )
}