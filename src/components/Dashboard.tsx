import type { Goal } from './goals'
import type { LifeCategory } from './categoryData'
import Welcome from './Welcome'
import QuoteCard from './QuoteCard'
import StatsCards from './StatsCards'
import Journey from './Journey'
import LifeCategories from './LifeCategories'
import Priorities from './Priorities'
import HabitPreview from './HabitPreview'
import QuickActions from './QuickActions'
import { useHabits } from './useHabits'

export default function Dashboard({ onNavigate, goals, categories, onOpenCategory }: { onNavigate: (page: string) => void; goals: Goal[]; categories: LifeCategory[]; onOpenCategory: (id: string) => void }) {
  const habits = useHabits()
  return <div className="dashboard-page">
    <Welcome onOpenGoals={() => onNavigate('My 2027 Goals')} />
    <section className="dashboard-section">
      <div className="dashboard-section-title"><div><p>Overview</p><h2>At a glance</h2></div><span>Live planner data</span></div>
      <StatsCards streak={habits.streak} goals={goals} log={habits.log} />
    </section>
    <div className="dashboard-main-grid">
      <Journey goals={goals} />
      <div id="priorities"><Priorities onOpen={() => onNavigate('Daily Planner')} /></div>
    </div>
    <LifeCategories goals={goals} categories={categories} onOpen={onOpenCategory} />
    <div className="dashboard-main-grid">
      <div id="habits"><HabitPreview {...habits} /></div>
      <QuoteCard />
    </div>
    <QuickActions onNavigate={onNavigate} />
  </div>
}
