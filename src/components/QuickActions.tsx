import { motion } from 'framer-motion'
import { ArrowUpRight, BookOpen, CalendarCheck, Images, Repeat, Target, Wallet } from 'lucide-react'

export default function QuickActions({ onNavigate }: { onNavigate: (page: string) => void }) {
  const goTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  const openPage = (page: string) => {
    window.scrollTo(0, 0)
    onNavigate(page)
  }

  const actions = [
    { label: 'Add a New Goal', icon: Target, run: () => openPage('My 2027 Goals') },
    { label: 'Plan My Day', icon: CalendarCheck, run: () => openPage('Daily Planner') },
    { label: 'Record a Habit', icon: Repeat, run: () => goTo('habits') },
    { label: 'Add Financial Record', icon: Wallet, run: () => openPage('Financial Goals') },
    { label: 'Write Journal Entry', icon: BookOpen, run: () => openPage('Reflection Journal') },
    { label: 'Update Vision Board', icon: Images, run: () => openPage('My Vision Board') },
  ]

  return (
    <section>
      <div className="dashboard-section-title"><div><p>Shortcuts</p><h2>Quick Actions</h2></div></div>
      <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-3">
        {actions.map(({ label, icon: Icon, run }, index) => (
          <motion.button
            key={label}
            onClick={run}
            whileHover={{ y: -4 }}
            whileTap={{ scale: 0.97 }}
            data-visual={['summit', 'planning', 'planning', 'finance', 'journal', 'skyline'][index]}
            className="dashboard-action visual-action flex cursor-pointer items-center gap-3 p-4 text-left"
          >
            <span className="dashboard-action-icon"><Icon size={20} /></span>
            <span className="flex-1 font-medium text-navy dark:text-white">{label}</span><ArrowUpRight size={16} className="text-muted dark:text-white/50" />
          </motion.button>
        ))}
      </div>
    </section>
  )
}