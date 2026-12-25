import { useEffect, useState, type FormEvent } from 'react'
import { motion } from 'framer-motion'
import { ArrowRight, CalendarDays, Pencil, Sparkles } from 'lucide-react'
import { useLocalToday } from './useLocalToday'

function useSaved(key: string, fallback: string) {
  const [value, setValue] = useState(() => localStorage.getItem(key) ?? fallback)
  useEffect(() => localStorage.setItem(key, value), [key, value])
  return [value, setValue] as const
}

function countdown(now: Date) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const daysTo = (date: Date) => Math.round((date.getTime() - today.getTime()) / 86400000)
  if (now.getFullYear() < 2027) return daysTo(new Date(2027, 0, 1)) + ' days to 2027'
  if (now.getFullYear() === 2027) return daysTo(new Date(2027, 11, 31)) + ' days left in 2027'
  return '2027 complete'
}

export default function Welcome({ onOpenGoals }: { onOpenGoals: () => void }) {
  const [word, setWord] = useSaved('visionWord', 'Becoming')
  const [statement, setStatement] = useSaved('visionStatement', '')
  const [editing, setEditing] = useState(false)
  const [draftWord, setDraftWord] = useState('')
  const [draftStatement, setDraftStatement] = useState('')
  const now = useLocalToday()
  const date = now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
  const edit = () => { setDraftWord(word); setDraftStatement(statement); setEditing(true) }
  const save = (e: FormEvent) => {
    e.preventDefault()
    setWord(draftWord.trim() || 'Becoming'); setStatement(draftStatement.trim()); setEditing(false)
  }

  return <section className="space-y-3">
    <div className="vision-hero">
      <img src={import.meta.env.BASE_URL + 'vision-abstract.png'} alt="" aria-hidden="true" className="vision-hero-art" />
      <div className="vision-hero-shade" aria-hidden="true" />
      <div className="vision-hero-glow" aria-hidden="true" />
      <motion.div className="vision-hero-content" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55 }}>
        <div className="vision-hero-eyebrow"><span className="vision-live-dot" /> <CalendarDays size={14} /> {date}</div>
        <p className="vision-hero-kicker">Welcome back</p>
        <h1>2027: My Year of <span>{word.trim() || 'Becoming'}</span></h1>
        <p className="vision-hero-description">{statement || 'Your vision, your goals, your journey. Make every step count.'}</p>
        <div className="vision-hero-actions">
          <button onClick={onOpenGoals} className="vision-hero-primary">View goals <ArrowRight size={16} /></button>
          <button onClick={edit} aria-expanded={editing} className="vision-hero-secondary"><Pencil size={15} /> Edit vision</button>
        </div>
      </motion.div>
      <div className="vision-hero-caption"><Sparkles size={13} /> {countdown(now)}</div>
    </div>
    {editing && <form onSubmit={save} className="dashboard-panel grid gap-4 p-5 sm:grid-cols-2">
      <label className="text-sm font-medium text-navy dark:text-white">Vision word
        <input autoFocus maxLength={16} value={draftWord} onChange={(e) => setDraftWord(e.target.value)}
          className="mt-1 block w-full rounded-xl border border-navy/15 bg-ivory px-3 py-2 dark:border-white/15 dark:bg-navy" />
      </label>
      <label className="text-sm font-medium text-navy dark:text-white sm:col-span-2">My vision statement
        <textarea rows={3} value={draftStatement} onChange={(e) => setDraftStatement(e.target.value)}
          className="mt-1 block w-full rounded-xl border border-navy/15 bg-ivory px-3 py-2 dark:border-white/15 dark:bg-navy" />
      </label>
      <div className="flex gap-2 sm:col-span-2">
        <button className="rounded-xl bg-emerald px-4 py-2 text-sm font-semibold text-white">Save vision</button>
        <button type="button" onClick={() => setEditing(false)} className="rounded-xl border border-navy/15 px-4 py-2 text-sm dark:border-white/15">Cancel</button>
      </div>
    </form>}
  </section>
}
