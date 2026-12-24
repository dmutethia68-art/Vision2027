import { useState } from 'react'
import { Bell, Moon, Search, Settings, Sun } from 'lucide-react'

const pages = [
  'Dashboard', 'My Vision Board', 'My 2027 Goals', 'Life Categories',
  'Monthly Planner', 'Weekly Planner', 'Daily Planner', 'Habit Tracker',
  'Financial Goals', 'My Bucket List', 'Reflection Journal', 'Yearly Progress',
  'Settings & Backup',
]

type Props = {
  page: string
  dark: boolean
  onSelect: (page: string) => void
  onToggleTheme: () => void
}

export default function Header({ page, dark, onSelect, onToggleTheme }: Props) {
  const [query, setQuery] = useState('')
  const [showAlerts, setShowAlerts] = useState(false)

  const search = (value: string) => {
    const match = pages.find((p) => p.toLowerCase() === value.toLowerCase())
    if (match) onSelect(match)
    setQuery(match ? '' : value)
  }

  const iconButton =
    'cursor-pointer rounded-lg p-2 text-muted hover:bg-navy/5 dark:text-white/70 dark:hover:bg-white/10'

  return (
    <header className="app-topbar flex flex-wrap items-center justify-between gap-3 border-b border-navy/10 px-6 py-3 dark:border-white/10">
      <p className="text-sm text-muted dark:text-white/60">
        Workspace / <span className="font-medium text-navy dark:text-white">{page}</span>
      </p>

       <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-2 rounded-lg border border-navy/10 bg-white px-3 py-2 dark:border-white/10 dark:bg-white/5">
          <Search size={16} className="text-muted" />
          <input
            list="pages"
            value={query}
            onChange={(e) => search(e.target.value)}
            placeholder="Search pages..."
            aria-label="Search pages"
            className="w-20 bg-transparent sm:w-36 text-sm text-navy outline-none dark:text-white"
          />
          <datalist id="pages">
            {pages.map((p) => <option key={p} value={p} />)}
          </datalist>
        </label>

        <div className="relative">
          <button className={iconButton} aria-label="Notifications" onClick={() => setShowAlerts(!showAlerts)}>
            <Bell size={18} />
          </button>
          {showAlerts && (
            <div className="absolute right-0 z-10 mt-2 w-52 rounded-lg bg-white p-4 text-sm text-muted shadow-lg">
              No notifications yet.
            </div>
          )}
        </div>

        <button className={iconButton} aria-label="Toggle theme" onClick={onToggleTheme}>
          {dark ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <button className={iconButton} aria-label="Settings" onClick={() => onSelect('Settings & Backup')}>
          <Settings size={18} />
        </button>
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald text-sm font-semibold text-white">
          SD
        </div>
      </div>
    </header>
  )
}