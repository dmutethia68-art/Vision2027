import { motion } from 'framer-motion'
import {
  BookOpen, CalendarCheck, CalendarDays, CalendarRange, Compass, Images,
  LayoutDashboard, ListChecks, PanelLeftClose, PanelLeftOpen, Repeat,
  Settings, Shapes, Target, TrendingUp, Wallet, type LucideIcon,
} from 'lucide-react'

type Item = [string, LucideIcon]

const groups: { title: string; items: Item[] }[] = [
  { title: 'Workspace', items: [
    ['Dashboard', LayoutDashboard], ['My Vision Board', Images],
    ['My 2027 Goals', Target], ['Life Categories', Shapes],
  ] },
  { title: 'Planning', items: [
    ['Monthly Planner', CalendarDays], ['Weekly Planner', CalendarRange],
    ['Daily Planner', CalendarCheck], ['Habit Tracker', Repeat],
  ] },
  { title: 'Personal Growth', items: [
    ['Financial Goals', Wallet], ['My Bucket List', ListChecks],
    ['Reflection Journal', BookOpen], ['Yearly Progress', TrendingUp],
  ] },
]

type Props = {
  active: string
  collapsed: boolean
  onSelect: (page: string) => void
  onToggle: () => void
}

export default function Sidebar({ active, collapsed, onSelect, onToggle }: Props) {
  const renderItem = ([label, Icon]: Item) => (
    <button
      key={label}
      onClick={() => onSelect(label)}
      title={collapsed ? label : undefined}
      aria-label={label}
      aria-current={active === label ? 'page' : undefined}
      className={`relative flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors hover:bg-white/10 hover:text-white ${
        active === label ? 'bg-white/10 text-white' : 'text-white/70'
      }`}
    >
      {active === label && (
        <motion.span layoutId="active" className="absolute left-0 h-5 w-1 rounded-full bg-gold" />
      )}
      <Icon size={18} className="shrink-0" />
      {!collapsed && <span className="truncate">{label}</span>}
    </button>
  )

  const Toggle = collapsed ? PanelLeftOpen : PanelLeftClose

  return (
    <motion.aside
      initial={false}
      animate={{ width: collapsed ? 72 : 256 }}
      className="app-sidebar sticky top-0 flex h-screen shrink-0 flex-col overflow-hidden p-3"
    >
      <div className="flex items-center gap-3 px-2 py-2">
        <span className="app-brand-mark shrink-0"><Compass size={25} className="text-gold" /></span>
        {!collapsed && (
          <div className="whitespace-nowrap">
            <p className="font-heading text-lg font-bold text-white">2027 VISION</p>
            <p className="text-[10px] tracking-widest text-gold">PERSONAL COMMAND CENTRE</p>
          </div>
        )}
      </div>

      <nav className="mt-3 flex-1 overflow-y-auto overflow-x-hidden [scrollbar-width:thin] [scrollbar-color:rgba(255,255,255,0.2)_transparent]">
        {groups.map((group) => (
          <div key={group.title} className="mb-4">
            {!collapsed && (
              <p className="mb-1 px-3 text-[11px] font-semibold uppercase tracking-wider text-white/40">
                {group.title}
              </p>
            )}
            {group.items.map(renderItem)}
          </div>
        ))}
      </nav>

      <div className="border-t border-white/10 pt-2">
        {renderItem(['Settings & Backup', Settings])}
        <button
          onClick={onToggle}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm text-white/70 hover:bg-white/10"
        >
          <Toggle size={18} className="shrink-0" />
          {!collapsed && <span>Collapse</span>}
        </button>
      </div>
    </motion.aside>
  )
}
