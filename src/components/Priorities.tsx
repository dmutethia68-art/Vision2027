import { useState, type FormEvent } from 'react'
import { dateKey } from './monthlyPlannerData'
import { priorityLevels, useDailyPriorities, type DailyPriority } from './dailyPriorities'
import { ArrowRight, Plus, Trash2 } from 'lucide-react'

type Priority = DailyPriority['priority']
const order = priorityLevels
const colors = { High: 'bg-red-500', Medium: 'bg-gold', Low: 'bg-emerald' }

export default function Priorities({ onOpen }: { onOpen: () => void }) {
  const [date] = useState(() => dateKey(new Date()))
  const [tasks, setTasks] = useDailyPriorities(date)
  const [title, setTitle] = useState('')
  const [priority, setPriority] = useState<Priority>('High')

  const done = tasks.filter((t) => t.done).length
  const percent = tasks.length ? Math.round((done / tasks.length) * 100) : 0
  const sorted = [...tasks].sort((a, b) => order.indexOf(a.priority) - order.indexOf(b.priority))

  const addTask = (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim() || tasks.length >= 3) return
    setTasks([...tasks, { id: Date.now(), title: title.trim(), priority, done: false }])
    setTitle('')
  }

  const field =
    'rounded-lg border border-navy/10 bg-ivory px-3 py-2 text-sm text-navy outline-none focus:border-gold dark:border-white/10 dark:bg-navy dark:text-white'

  return (
    <section className="dashboard-panel visual-panel" data-visual="planning">
      <h2 className="font-heading text-2xl font-bold text-navy dark:text-white">Focus on What Matters</h2>
      <p className="mt-1 text-sm text-muted dark:text-white/60">
        {done} of {tasks.length} completed ({percent}%)
      </p>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-navy/10 dark:bg-white/10">
        <div className="h-full bg-emerald transition-all" style={{ width: `${percent}%` }} />
      </div>

      <ul className="mt-5 space-y-2">
        {tasks.length === 0 && (
          <li className="text-sm text-muted dark:text-white/60">No priorities yet. What must get done today?</li>
        )}
        {sorted.map((task) => (
          <li key={task.id} className="flex items-center gap-3 rounded-xl bg-ivory p-4 dark:bg-white/5">
            <input
              type="checkbox"
              checked={task.done}
              onChange={() => setTasks(tasks.map((t) => (t.id === task.id ? { ...t, done: !t.done } : t)))}
              aria-label={`Complete ${task.title}`}
              className="h-5 w-5 accent-emerald"
            />
            <span className={`min-w-0 flex-1 break-words ${task.done ? 'text-muted line-through' : 'text-navy dark:text-white'}`}>
              {task.title}
            </span>
            <span className="flex items-center gap-1 text-xs text-muted dark:text-white/60">
              <span className={`h-2 w-2 rounded-full ${colors[task.priority]}`} />
              {task.priority}
            </span>
            <button
              onClick={() => setTasks(tasks.filter((t) => t.id !== task.id))}
              aria-label={`Delete ${task.title}`}
              className="cursor-pointer text-muted hover:text-red-500"
            >
              <Trash2 size={16} />
            </button>
          </li>
        ))}
      </ul>

      {tasks.length < 3 ? (
        <form onSubmit={addTask} className="mt-4 flex flex-wrap gap-2">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={100}
            placeholder="Add a priority"
            aria-label="Task title"
            className={`min-w-0 flex-1 ${field}`}
          />
          <select value={priority} onChange={(e) => setPriority(e.target.value as Priority)} aria-label="Priority" className={field}>
            {order.map((p) => <option key={p}>{p}</option>)}
          </select>
          <button type="submit" className="flex cursor-pointer items-center gap-1 rounded-lg bg-emerald px-4 py-2 text-sm text-white">
            <Plus size={16} /> Add
          </button>
        </form>
      ) : (
        <p className="mt-4 text-sm text-muted dark:text-white/60">Three priorities set. Finish these first.</p>
      )}

      <button onClick={onOpen} className="mt-4 flex cursor-pointer items-center gap-1 text-sm font-medium text-navy hover:underline dark:text-white">
        View daily planner <ArrowRight size={14} />
      </button>
    </section>
  )
}