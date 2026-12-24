import { lazy, Suspense, useEffect, useLayoutEffect, useState } from 'react'
import { pageVisuals } from './visualThemes'
import { loadGoals } from './components/goals'
import { MotionConfig } from 'framer-motion'
import Sidebar from './components/Sidebar'
import LocalCoach from './components/RoadmapAssistant'
import Header from './components/Header'
import Dashboard from './components/Dashboard'
import MobileNav from './components/MobileNav'
import GoalsPage from './components/GoalsPage'
import LifeCategoriesPage from './components/LifeCategoriesPage'
import VisionBoardPage from './components/VisionBoardPage'
const MonthlyPlanner = lazy(() => import('./components/MonthlyPlanner'))
const WeeklyPlanner = lazy(() => import('./components/WeeklyPlanner'))
const DailyPlanner = lazy(() => import('./components/DailyPlanner'))
const HabitTracker = lazy(() => import('./components/HabitTracker'))
const FinancialGoals = lazy(() => import('./components/FinancialGoals'))
import { useVisionBoard } from './components/useVisionBoard'
import { loadCategories } from './components/categoryData'
import { useBucketList } from './components/useBucketList'
const BucketList = lazy(() => import('./components/BucketList'))
const ReflectionJournal = lazy(() => import('./components/ReflectionJournal'))
const YearlyProgress = lazy(() => import('./components/YearlyProgress'))
const SettingsBackup = lazy(() => import('./components/SettingsBackup'))

function App() {
  const visionBoard = useVisionBoard()
  const bucketList = useBucketList()
  const [categories, setCategories] = useState(loadCategories)
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [goalCategory, setGoalCategory] = useState<string | null>(null)
  useEffect(() => { localStorage.setItem('lifeCategories', JSON.stringify(categories)) }, [categories])
  const [goals, setGoals] = useState(loadGoals)
  useEffect(() => { localStorage.setItem('goals', JSON.stringify(goals)) }, [goals])
  const [page, setPage] = useState('Dashboard')
  useLayoutEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }) }, [page])
  const [monthlyDate, setMonthlyDate] = useState<string | null>(null)
  const [dailyDate, setDailyDate] = useState<string | null>(null)
  const [collapsed, setCollapsed] = useState(() => window.innerWidth < 900)
  const [dark, setDark] = useState(() => localStorage.getItem('theme') === 'dark')

  const navigate = (next: string) => {
    setMonthlyDate(null)
    setDailyDate(null)
    window.scrollTo(0, 0)
    setSelectedCategory(null)
    setGoalCategory(null)
    setPage(next)
  }
  const openCategory = (id: string) => { setSelectedCategory(id); setPage('Life Categories'); window.scrollTo(0, 0) }
  const viewGoals = (id: string) => { setGoalCategory(id); setPage('My 2027 Goals'); window.scrollTo(0, 0) }

  const openMonth = (date: string) => { setMonthlyDate(date); setPage('Monthly Planner'); window.scrollTo(0, 0) }

  const openDay = (date: string) => { setDailyDate(date); setPage('Daily Planner'); window.scrollTo(0, 0) }

  const toggleTheme = () => {
    localStorage.setItem('theme', dark ? 'light' : 'dark')
    setDark(!dark)
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className={`min-h-screen font-body md:flex ${dark ? 'dark bg-[#0F1826]' : 'bg-ivory'}`}>
        <div className="hidden md:block">
          <Sidebar
            active={page}
            collapsed={collapsed}
            onSelect={navigate}
            onToggle={() => setCollapsed(!collapsed)}
          />
        </div>
        <MobileNav active={page} onSelect={navigate} />
        <div className="min-w-0 flex-1">
          <Header page={page} dark={dark} onSelect={navigate} onToggleTheme={toggleTheme} />
          <main data-visual={page === 'Dashboard' ? undefined : pageVisuals[page] ?? 'forest'} className={page === 'Dashboard' ? 'dashboard-main p-4 md:p-8 xl:p-10' : 'p-4 md:p-10'}>
            {page === 'Dashboard' ? (
                <Dashboard onNavigate={navigate} goals={goals} categories={categories} onOpenCategory={openCategory} />
            ) : page === 'My 2027 Goals' ? (
              <GoalsPage goals={goals} setGoals={setGoals} categories={categories} initialCategory={goalCategory} />
            ) : page === 'My Vision Board' ? (
              <VisionBoardPage {...visionBoard} />
            ) : page === 'Monthly Planner' ? (
              <Suspense fallback={<p>Loading monthly planner…</p>}><MonthlyPlanner goals={goals} initialDate={monthlyDate} onOpenDay={openDay} onOpenGoals={() => navigate('My 2027 Goals')} /></Suspense>
            ) : page === 'Weekly Planner' ? (
              <Suspense fallback={<p>Loading weekly planner…</p>}><WeeklyPlanner goals={goals} onOpenMonth={openMonth} onOpenDay={openDay} onOpenGoals={() => navigate('My 2027 Goals')} /></Suspense>
            ) : page === 'Daily Planner' ? (
              <Suspense fallback={<p>Loading daily planner…</p>}><DailyPlanner initialDate={dailyDate} onOpenMonth={openMonth} /></Suspense>
            ) : page === 'Habit Tracker' ? (
              <Suspense fallback={<p>Loading habit tracker…</p>}><HabitTracker /></Suspense>
            ) : page === 'Financial Goals' ? (
              <Suspense fallback={<p>Loading financial goals…</p>}><FinancialGoals /></Suspense>
            ) : page === 'My Bucket List' ? (
              <Suspense fallback={<p>Loading bucket list…</p>}><BucketList {...bucketList} categories={categories} /></Suspense>
            ) : page === 'Reflection Journal' ? (
              <Suspense fallback={<p>Loading reflection journal…</p>}><ReflectionJournal /></Suspense>
            ) : page === 'Yearly Progress' ? (
              <Suspense fallback={<p>Loading yearly progress…</p>}><YearlyProgress goals={goals} categories={categories}
                bucketItems={bucketList.items} onNavigate={navigate} onOpenMonth={openMonth} /></Suspense>
            ) : page === 'Settings & Backup' ? (
              <Suspense fallback={<p>Loading settings…</p>}><SettingsBackup dark={dark} onToggleTheme={toggleTheme}
                boardDirty={visionBoard.dirty} boardReady={visionBoard.ready && !visionBoard.loading && !visionBoard.saving} onNavigate={navigate} /></Suspense>
            ) : page === 'Life Categories' ? (
              <LifeCategoriesPage categories={categories} goals={goals} initialCategory={selectedCategory}
                onChange={setCategories} onViewGoals={viewGoals}
                bucketCategoryIds={bucketList.items.flatMap((item) => item.categoryId ? [item.categoryId] : [])} />
            ) : (
              <>
                <h1 className="font-heading text-4xl font-bold text-navy dark:text-white">{page}</h1>
                <p className="mt-3 text-muted dark:text-white/60">This section is coming soon.</p>
              </>
            )}
          </main>
          <LocalCoach goals={goals} />
        </div>
      </div>
    </MotionConfig>
  )
}

export default App

