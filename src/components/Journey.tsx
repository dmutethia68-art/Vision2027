import { useState } from 'react'
import { motion } from 'framer-motion'
import type { Goal } from './goals'
import { useLocalToday } from './useLocalToday'

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export default function Journey({ goals }: { goals: Goal[] }) {
  const [preview, setPreview] = useState(false)
  const now = useLocalToday()
  const preparing = now.getFullYear() < 2027
  const showProgress = !preparing || preview || goals.length > 0
  const daysLeft = Math.round(
    (new Date(2027, 0, 1).getTime() - new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) / 86400000,
  )

  const total = goals.length
  const done = goals.filter((g) => g.done).length
  const inProgress = goals.filter((g) => !g.done && g.progress > 0).length
  const percent = total ? Math.round((done / total) * 100) : 0

  const activeMonth = now.getFullYear() === 2027 ? now.getMonth() : preparing ? -1 : 11

  const message = !showProgress
    ? 'Prepare well. Clear goals make January easier.'
    : percent === 100
      ? 'Every goal complete. Reflect, then aim higher.'
      : 'Choose your next goal and take one step today.'

  const summary = [
    ['Total goals', total],
    ['Completed', done],
    ['In progress', inProgress],
    ['Not started', total - done - inProgress],
  ]

  return (
    <section className="dashboard-panel visual-panel" data-visual="summit">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-heading text-2xl font-bold text-navy dark:text-white">Your 2027 Journey</h2>
        {preparing && goals.length === 0 && (
          <button
            onClick={() => setPreview(!preview)}
            className="cursor-pointer rounded-lg border border-gold px-3 py-2 text-sm text-navy hover:bg-gold/10 dark:text-white"
          >
            {preview ? 'Back to countdown' : 'Preview goal progress'}
          </button>
        )}
      </div>

      <div className="mt-6 flex flex-col items-center gap-8 md:flex-row">
        <div className="relative h-36 w-36 shrink-0">
          <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
            <circle cx="60" cy="60" r="52" fill="none" strokeWidth="10" className="stroke-navy/10 dark:stroke-white/10" />
            {showProgress && percent > 0 && (
              <motion.circle
                cx="60" cy="60" r="52" fill="none" strokeWidth="10" strokeLinecap="round"
                className="stroke-emerald"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: percent / 100 }}
                transition={{ duration: 1.2 }}
              />
            )}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <p className="font-heading text-4xl font-bold text-navy dark:text-white">
              {showProgress ? `${percent}%` : daysLeft}
            </p>
            <p className="text-xs text-muted dark:text-white/60">
              {showProgress ? 'goals completed' : 'days to go'}
            </p>
          </div>
        </div>

        <div className="w-full">
          <div className="grid grid-cols-2 gap-3">
            {summary.map(([label, value]) => (
              <div key={label} className="rounded-xl bg-ivory p-4 dark:bg-white/5">
                <p className="text-2xl font-semibold text-navy dark:text-white">{showProgress ? value : '–'}</p>
                <p className="text-xs text-muted dark:text-white/60">{label}</p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-muted dark:text-white/70">{message}</p>
          {showProgress && <p className="mt-1 text-xs text-muted dark:text-white/50">From your goals</p>}
        </div>
      </div>

      <div className="mt-8 overflow-x-auto">
        <ol className="flex min-w-[520px]">
          {months.map((month, i) => (
            <li key={month} className="flex-1 text-center">
              <div className={`h-1.5 ${i <= activeMonth ? 'bg-emerald' : 'bg-navy/10 dark:bg-white/10'}`} />
              <p
                aria-current={i === activeMonth && !preparing ? 'date' : undefined}
                className={`mt-2 text-xs ${i === activeMonth ? 'font-semibold text-emerald' : 'text-muted dark:text-white/60'}`}
              >
                {month}
              </p>
            </li>
          ))}
        </ol>
        <p className="mt-2 text-xs text-muted dark:text-white/50">
          The timeline shows time passing. The circle shows goals completed.
        </p>
      </div>
    </section>
  )
}