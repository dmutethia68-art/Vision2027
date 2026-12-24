import { motion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import type { Goal } from './goals'
import type { LifeCategory } from './categoryData'
import CategoryIcon from './CategoryIcon'

type Props = { goals: Goal[]; categories: LifeCategory[]; onOpen: (id: string) => void }

export default function LifeCategories({ onOpen, goals: allGoals, categories }: Props) {
  return (
    <section>
      <div className="dashboard-section-title"><div><p>Life areas</p><h2>Your Life at a Glance</h2></div></div>
      <p className="mt-1 text-sm text-muted dark:text-white/60">Progress from your goals</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {categories.map(({ id, name, description, color }) => {
          const goals = allGoals.filter((g) => g.category === id)
          const done = goals.filter((g) => g.done).length
          const percent = goals.length ? Math.round(done / goals.length * 100) : 0
          return (
            <motion.article key={id} whileHover={{ y: -4 }}
              className="dashboard-category" data-visual={id}
              style={{ borderTopColor: color }}>
              <div className="category-cover" aria-hidden="true" />
              <div className="category-body">
              <div className="dashboard-category-icon" style={{ backgroundColor: color + '18' }}><CategoryIcon id={id} color={color} /></div>
              <h3 className="mt-3 font-semibold text-navy dark:text-white">{name}</h3>
              <p className="mt-1 text-sm text-muted dark:text-white/60">{description}</p>
              <div className="mt-4 flex justify-between text-xs text-muted dark:text-white/60">
                <span>{done} of {goals.length} goals completed</span><span>{percent}%</span>
              </div>
              <div role="progressbar" aria-label={name + ' progress'} aria-valuenow={percent}
                aria-valuemin={0} aria-valuemax={100} className="mt-2 h-2 overflow-hidden rounded-full bg-navy/10 dark:bg-white/10">
                <div className="h-full rounded-full" style={{ backgroundColor: color, width: percent + '%' }} />
              </div>
              <button onClick={() => onOpen(id)} aria-label={'View ' + name}
                className="mt-4 flex cursor-pointer items-center gap-1 text-sm font-medium text-navy hover:underline dark:text-white">
                View category <ArrowRight size={14} />
              </button>
              </div>
            </motion.article>
          )
        })}
      </div>
    </section>
  )
}