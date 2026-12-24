import { useState, type Dispatch, type SetStateAction } from 'react'
import { motion } from 'framer-motion'
import { Check, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react'
import GoalForm from './GoalForm'
import { dateKey } from './monthlyPlannerData'
import { useLocalToday } from './useLocalToday'
import { timeframes, type Goal } from './goals'
import type { LifeCategory } from './categoryData'

type Props = { goals: Goal[]; setGoals: Dispatch<SetStateAction<Goal[]>>; categories: LifeCategory[]; initialCategory: string | null }

export default function GoalsPage({ goals, setGoals, categories, initialCategory }: Props) {
  const [categoryFilter, setCategoryFilter] = useState(initialCategory ?? 'All')
  const [editing, setEditing] = useState<Goal | 'new' | null>(null)
  const [filter, setFilter] = useState('All')
  const [deleting, setDeleting] = useState<number | null>(null)


  const update = (id: number, changes: Partial<Goal>) =>
    setGoals(goals.map((g) => (g.id === id ? { ...g, ...changes } : g)))

  const save = (goal: Goal) => {
    setGoals(goals.some((g) => g.id === goal.id) ? goals.map((g) => (g.id === goal.id ? goal : g)) : [...goals, goal])
    setFilter('All')
    setEditing(null)
  }

  const done = goals.filter((g) => g.done).length
  const percent = goals.length ? Math.round((done / goals.length) * 100) : 0
  const shown = goals
    .filter((g) => (filter === 'All' || g.timeframe === filter) && (categoryFilter === 'All' || g.category === categoryFilter))
    .sort((a, b) => Number(a.done) - Number(b.done) || a.deadline.localeCompare(b.deadline))
  const today = dateKey(useLocalToday())
  const action = 'flex cursor-pointer items-center gap-1 text-sm text-navy hover:underline dark:text-white'

  return (
    <div className="space-y-6">
      <div className="section-intro flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-4xl font-bold text-navy dark:text-white">My 2027 Goals</h1>
          <p className="mt-2 text-muted dark:text-white/60">{done} of {goals.length} completed ({percent}%)</p>
        </div>
        <button onClick={() => setEditing('new')} className="flex cursor-pointer items-center gap-1 rounded-lg bg-emerald px-4 py-2 text-white">
          <Plus size={16} /> Add goal
        </button>
      </div>

      {editing && (
        <GoalForm
          key={editing === 'new' ? 'new' : editing.id}
          goal={editing === 'new' ? null : editing}
          categories={categories}
          initialCategory={categoryFilter === 'All' ? null : categoryFilter}
          onSave={save}
          onCancel={() => setEditing(null)}
        />
      )}

      <label className="block text-sm text-navy dark:text-white">Life category
        <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}
          className="ml-2 rounded-lg border border-navy/10 bg-white px-3 py-2 dark:bg-navy">
          <option value="All">All categories</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </label>

      <div className="flex flex-wrap gap-2">
        {['All', ...timeframes].map((t) => (
          <button
            key={t}
            onClick={() => setFilter(t)}
            aria-pressed={filter === t}
            className={`cursor-pointer rounded-full border px-4 py-1 text-sm ${
              filter === t ? 'border-navy bg-navy text-white dark:border-gold' : 'border-navy/20 text-muted dark:border-white/20 dark:text-white/70'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {shown.length === 0 && <p className="text-muted dark:text-white/60">No goals here yet. Add your first one.</p>}

      <div className="grid gap-4 lg:grid-cols-2">
        {shown.map((goal) => {
          const progress = goal.done ? 100 : goal.progress
          const overdue = !goal.done && goal.deadline < today

          return (
            <motion.article layout key={goal.id} data-visual={goal.category} className="rounded-2xl border border-navy/10 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-white/5">
              <p className="text-xs font-medium uppercase tracking-wider text-muted dark:text-white/60">
                {categories.find((c) => c.id === goal.category)?.name ?? 'Uncategorised'} · {goal.timeframe} · {goal.priority} priority
              </p>
              <h2 className={`mt-2 break-words text-xl font-semibold text-navy dark:text-white ${goal.done ? 'line-through opacity-60' : ''}`}>
                {goal.title}
              </h2>
              {goal.description && <p className="mt-1 break-words text-sm text-muted dark:text-white/70">{goal.description}</p>}
              <p className={`mt-2 text-xs ${overdue ? 'font-semibold text-red-500' : 'text-muted dark:text-white/60'}`}>
                Due {new Date(`${goal.deadline}T12:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                {overdue && ' (overdue)'}
              </p>

              <div className="mt-4 h-2 overflow-hidden rounded-full bg-navy/10 dark:bg-white/10">
                <motion.div className="h-full bg-emerald" animate={{ width: `${progress}%` }} />
              </div>
              <label className="mt-2 flex items-center gap-3 text-sm text-navy dark:text-white">
                <input
                  type="range" min={0} max={95} step={5} value={progress} disabled={goal.done}
                  onChange={(e) => update(goal.id, { progress: Number(e.target.value) })}
                  aria-label={`Progress on ${goal.title}`}
                  className="min-w-0 flex-1 accent-emerald"
                />
                {progress}%
              </label>

              <div className="mt-4 flex flex-wrap gap-4">
                <button className={action} onClick={() => update(goal.id, { done: !goal.done })}>
                  {goal.done ? <><RotateCcw size={14} /> Reopen</> : <><Check size={14} /> Mark complete</>}
                </button>
                <button className={action} onClick={() => { setEditing(goal); window.scrollTo(0, 0) }}>
                  <Pencil size={14} /> Edit
                </button>
                <button
                  className={`${action} ${deleting === goal.id ? 'font-semibold !text-red-500' : ''}`}
                  onClick={() => (deleting === goal.id ? setGoals(goals.filter((g) => g.id !== goal.id)) : setDeleting(goal.id))}
                  onBlur={() => setDeleting(null)}
                >
                  <Trash2 size={14} /> {deleting === goal.id ? 'Click again to delete' : 'Delete'}
                </button>
              </div>
            </motion.article>
          )
        })}
      </div>
    </div>
  )
}