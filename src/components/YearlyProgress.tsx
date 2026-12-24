import { useMemo, useState } from 'react'
import { BookOpen, CalendarDays, ChevronLeft, ChevronRight, Flame, ListChecks, Target, Wallet } from 'lucide-react'
import type { Goal } from './goals'
import type { LifeCategory } from './categoryData'
import type { BucketItem } from './bucketData'
import { loadFinance, formatMoney } from './financeData'
import { convertMinorUnits } from './exchangeRates'
import { useExchangeRate } from './useExchangeRate'
import { loadJournal } from './journalData'
import { loadHabitHistory, summarizeYear } from './yearlyProgressData'

const panel = 'rounded-2xl border border-navy/10 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-white/5 sm:p-6'
const heading = 'font-heading text-2xl font-bold text-navy dark:text-white'
const muted = 'text-sm text-muted dark:text-white/60'
const secondary = 'inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-navy/15 px-3 py-2 text-sm font-medium text-navy hover:border-gold dark:border-white/20 dark:text-white disabled:cursor-not-allowed disabled:opacity-40'
const primary = 'inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-emerald px-3 py-2 text-sm font-medium text-white'
const metrics = [
  { key: 'goals', label: 'Goals due' },
  { key: 'habitDays', label: 'Habit days' },
  { key: 'reflections', label: 'Reflections' },
] as const
type Metric = typeof metrics[number]['key']
const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export default function YearlyProgress({ goals, categories, bucketItems, onNavigate, onOpenMonth }: {
  goals: Goal[]; categories: LifeCategory[]; bucketItems: BucketItem[]
  onNavigate: (page: string) => void; onOpenMonth: (date: string) => void
}) {
  const [year, setYear] = useState(() => Math.max(2027, new Date().getFullYear()))
  const [yearInput, setYearInput] = useState(String(year))
  const [metric, setMetric] = useState<Metric>('habitDays')
  const [sources] = useState(() => ({
    finance: loadFinance(), journal: loadJournal(), log: loadHabitHistory(),
  }))
  const summary = useMemo(() => summarizeYear(year, goals, categories, sources.log, sources.finance,
    sources.journal.entries, bucketItems), [year, goals, categories, sources, bucketItems])
  const max = Math.max(1, ...summary.months.map((m) => m[metric]))
  const displayCurrency = sources.finance.displayCurrency ?? sources.finance.currency
  const referenceRate = useExchangeRate(sources.finance.currency, displayCurrency)
  const rate = displayCurrency === sources.finance.currency ? 1 : referenceRate.rate
  const money = (value: number) => rate === null ? formatMoney(value, sources.finance.currency)
    : formatMoney(convertMinorUnits(value, rate), displayCurrency)
  const changeYear = (next: number) => {
    if (next < 1900 || next > 9999) return
    setYear(next); setYearInput(String(next))
  }
  const cards = [
    { label: 'Goals completed', value: summary.goals.percent + '%', note: summary.goals.completed + ' of ' + summary.goals.total + ' due this year', icon: Target, page: 'My 2027 Goals' },
    { label: 'Habit days', value: summary.habits.days, note: summary.habits.checks + ' recorded habit checks', icon: Flame, page: 'Habit Tracker' },
    { label: 'Reflections', value: summary.reflections, note: 'Active journal entries', icon: BookOpen, page: 'Reflection Journal' },
    { label: 'Bucket list', value: summary.bucketCompleted, note: 'Experiences completed this year', icon: ListChecks, page: 'My Bucket List' },
  ]
  return <div className="space-y-6">
    <header className="rounded-3xl bg-navy p-6 text-white sm:p-9">
      <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold">Annual review</p>
      <h1 className="mt-2 font-heading text-4xl font-bold sm:text-5xl">Yearly Progress</h1>
      <p className="mt-2 text-sm text-white/75">Review your goals, consistency and reflections across the year.</p>
    </header>
    <div className="flex flex-wrap items-center gap-3">
      <button aria-label="Previous year" disabled={year <= 1900} onClick={() => changeYear(year - 1)} className={secondary}><ChevronLeft size={18} /></button>
      <label className="text-sm font-medium text-navy dark:text-white">Review year
        <input type="number" min={1900} max={9999} value={yearInput} onChange={(e) => {
          const value = e.target.value
          setYearInput(value)
          if (/^\d{4}$/.test(value) && Number(value) >= 1900) setYear(Number(value))
        }} onBlur={() => setYearInput(String(year))}
          className="ml-2 w-24 rounded-lg border border-navy/15 bg-ivory px-2 py-2 text-navy dark:border-white/15 dark:bg-navy dark:text-white" />
      </label>
      <button aria-label="Next year" disabled={year >= 9999} onClick={() => changeYear(year + 1)} className={secondary}><ChevronRight size={18} /></button>
    </div>
    <section aria-label="Year overview" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map(({ label, value, note, icon: Icon, page }) => <article key={label} className={panel}>
        <div className="flex items-center justify-between gap-2"><h2 className={muted}>{label}</h2><Icon size={20} className="text-gold" /></div>
        <p className="mt-2 font-heading text-4xl font-bold text-navy dark:text-white">{value}</p>
        <p className={muted + ' mt-1'}>{note}</p>
        <button onClick={() => onNavigate(page)} className="mt-3 cursor-pointer text-sm font-medium text-emerald hover:underline dark:text-gold">View {page}</button>
      </article>)}
    </section>
    <section className={panel + ' space-y-4'}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className={heading + ' flex items-center gap-2'}><CalendarDays size={21} className="text-gold" /> Monthly overview</h2>
        <div className="flex flex-wrap gap-2">
          {metrics.map((m) => <button key={m.key} aria-pressed={metric === m.key} onClick={() => setMetric(m.key)}
            className={metric === m.key ? primary : secondary}>{m.label}</button>)}
        </div>
      </div>
      <p className={muted}>Select a month to open its planner. {metric === 'goals' ? 'Counts goals by deadline.' : metric === 'habitDays' ? 'Counts days with at least one recorded habit check.' : 'Counts active journal entries by date.'}</p>
      <div className="overflow-x-auto pb-2">
        <div className="grid min-w-[540px] grid-cols-12 gap-2">
          {summary.months.map((m, index) => <button key={m.key} onClick={() => onOpenMonth(m.key + '-01')}
            aria-label={monthNames[index] + ', ' + m[metric] + ' ' + metrics.find((v) => v.key === metric)?.label}
            className="flex cursor-pointer flex-col items-center gap-1 rounded-lg px-1 py-2 hover:bg-navy/5 dark:hover:bg-white/10">
            <span className="text-xs font-medium text-navy dark:text-white">{m[metric]}</span>
            <span className="flex h-32 w-full items-end overflow-hidden rounded-md bg-navy/5 dark:bg-white/10">
              <span className="w-full rounded-md bg-emerald" style={{ height: (m[metric] / max * 100) + '%' }} />
            </span>
            <span className="text-xs text-muted dark:text-white/60">{monthNames[index]}</span>
          </button>)}
        </div>
      </div>
    </section>
    <section className={panel + ' space-y-4'}>
      <h2 className={heading}>Goals by life category</h2>
      <p className={muted}>Current completion status of goals with a deadline in {year}.</p>
      {summary.categoryRows.map((c) => <div key={c.id || 'uncategorised'}>
        <div className="flex flex-wrap justify-between gap-2 text-sm text-navy dark:text-white">
          <span>{c.name}</span><span>{c.done}/{c.total} · {c.percent}%</span>
        </div>
        <div role="progressbar" aria-label={c.name} aria-valuenow={c.percent} aria-valuemin={0} aria-valuemax={100}
          className="mt-2 h-2 overflow-hidden rounded-full bg-navy/10 dark:bg-white/10">
          <div className="h-full rounded-full" style={{ width: c.percent + '%', backgroundColor: c.color }} />
        </div>
      </div>)}
    </section>
    <section className={panel + ' space-y-4'}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className={heading + ' flex items-center gap-2'}><Wallet size={21} className="text-gold" /> Financial overview</h2>
        <button onClick={() => onNavigate('Financial Goals')} className={secondary}>View financial goals</button>
      </div>
      {displayCurrency !== sources.finance.currency && <p role="status" aria-live="polite" className={muted}>
        {rate === null ? referenceRate.loading ? 'Loading exchange rate. Values remain in ' + sources.finance.currency + '.'
          : referenceRate.error ?? 'Values remain in ' + sources.finance.currency + '.'
          : 'Converted from ' + sources.finance.currency + ' at the ' + displayCurrency + ' reference rate dated ' + referenceRate.date + '.'}
      </p>}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ['Income', summary.finance.income], ['Expenses', summary.finance.expenses],
          ['Net income', summary.finance.net], ['Savings contributions', summary.finance.savings],
        ].map(([name, value]) => <div key={name} className="rounded-xl bg-ivory p-3 dark:bg-white/5">
          <p className={muted}>{name}</p><p className="mt-1 break-words font-heading text-xl font-bold text-navy dark:text-white">{money(Number(value))}</p>
        </div>)}
      </div>
      <p className={muted}>Based on dated financial records and savings contributions. Trading results are tracked separately in Financial Goals.</p>
    </section>
    {sources.journal.error && <p role="alert" className="text-sm text-red-500">{sources.journal.error} Reflection totals may be incomplete.</p>}
    <p className="text-xs text-muted dark:text-white/60">This dashboard reads your saved browser data. Goal completion reflects current status, since completion dates are not recorded for goals.</p>
  </div>
}
