import { useEffect, useState } from 'react'
import { convertMinorUnits } from './exchangeRates'
import { useExchangeRate } from './useExchangeRate'
import { ArrowDownLeft, ArrowUpRight, CircleDollarSign, Pencil, Plus, Trash2, Wallet } from 'lucide-react'
import FinanceEditor, { type FinanceEditorState, type FinanceResult } from './FinanceEditor'
import {
  currencies, formatMoney, loadFinance, recordTotals, saveFinance, savingsTotal,
  type Currency, type FinanceData,
} from './financeData'

import { dateKey, monthDate } from './monthlyPlannerData'

function toEditorCurrency(editor: FinanceEditorState, rate: number): FinanceEditorState {
  if (rate === 1 || !editor.item) return editor
  switch (editor.kind) {
    case 'record': return { ...editor, item: { ...editor.item, amount: convertMinorUnits(editor.item.amount, rate) } }
    case 'goal': return { ...editor, item: { ...editor.item, target: convertMinorUnits(editor.item.target, rate) } }
    case 'saving': return { ...editor, item: { ...editor.item, amount: convertMinorUnits(editor.item.amount, rate) } }
    case 'trade': return { ...editor, item: { ...editor.item, pnl: convertMinorUnits(editor.item.pnl, rate) } }
  }
}

function toBaseCurrency(result: FinanceResult, rate: number): FinanceResult {
  const inBase = (amount: number) => Math.round(amount / rate)
  switch (result.kind) {
    case 'record': return { ...result, item: { ...result.item, amount: inBase(result.item.amount) } }
    case 'goal': return { ...result, item: { ...result.item, target: inBase(result.item.target) } }
    case 'saving': return { ...result, item: { ...result.item, amount: inBase(result.item.amount) } }
    case 'trade': return { ...result, item: { ...result.item, pnl: inBase(result.item.pnl) } }
  }
}

type Tab = 'Overview' | 'Transactions' | 'Savings goals' | 'Forex journal'
const tabs: Tab[] = ['Overview', 'Transactions', 'Savings goals', 'Forex journal']
const panel = 'rounded-2xl border border-navy/10 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-white/5 sm:p-6'
const heading = 'font-heading text-2xl font-bold text-navy dark:text-white'
const primary = 'inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-emerald px-4 py-2 text-sm font-medium text-white'
const secondary = 'inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-navy/15 px-3 py-2 text-sm font-medium text-navy hover:border-gold dark:border-white/20 dark:text-white disabled:cursor-not-allowed disabled:opacity-40'
const muted = 'text-sm text-muted dark:text-white/60'

function RemoveButton({ onRemove, disabled = false }: { onRemove: () => void; disabled?: boolean }) {
  const [confirm, setConfirm] = useState(false)
  return confirm ? <span className="inline-flex gap-2">
    <button onClick={() => { onRemove(); setConfirm(false) }} className="cursor-pointer text-sm font-medium text-red-500">Confirm remove</button>
    <button onClick={() => setConfirm(false)} className={secondary}>Cancel</button>
  </span> : <button disabled={disabled} onClick={() => setConfirm(true)} className={secondary}><Trash2 size={15} /> Remove</button>
}

export default function FinancialGoals() {
  const [data, setData] = useState(loadFinance)
  const [tab, setTab] = useState<Tab>('Overview')
  const [month, setMonth] = useState(() => dateKey(new Date()).slice(0, 7))
  const [allDates, setAllDates] = useState(false)
  const [editor, setEditor] = useState<FinanceEditorState | null>(null)
  const [currency, setCurrency] = useState<Currency>(data.displayCurrency ?? data.currency)
  const [rateRetry, setRateRetry] = useState(0)
  const [currencyError, setCurrencyError] = useState('')
  const referenceRate = useExchangeRate(data.currency, currency, rateRetry)
  const conversionRate = currency === data.currency ? 1 : referenceRate.rate
  const [storageError, setStorageError] = useState('')
  const money = (amount: number) => conversionRate === null
    ? formatMoney(amount, data.currency)
    : formatMoney(convertMinorUnits(amount, conversionRate), currency)
  const totals = recordTotals(data.records, month)
  const savedInMonth = data.savings.filter((s) => s.date.startsWith(month)).reduce((sum, s) => sum + s.amount, 0)
  const records = data.records.filter((r) => allDates || r.date.startsWith(month)).sort((a, b) => b.date.localeCompare(a.date))
  const trades = data.trades.filter((t) => allDates || t.date.startsWith(month)).sort((a, b) => b.date.localeCompare(a.date))

  useEffect(() => {
    try { saveFinance(data); setStorageError('') }
    catch { setStorageError('Your financial changes could not be saved in this browser. Check available storage before closing the page.') }
  }, [data])

  const switchTab = (next: Tab) => { setTab(next); setEditor(null); setAllDates(false) }
  const open = (next: FinanceEditorState) => {
    if (conversionRate === null && next.item) {
      setCurrencyError('Wait for a reference rate before editing an amount in ' + currency + '.')
      return
    }
    setCurrencyError('')
    setEditor(toEditorCurrency(next, conversionRate ?? 1))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const save = (result: FinanceResult) => {
    if (conversionRate === null) {
      setCurrencyError('Wait for a reference rate before saving this amount. Your existing totals remain in ' + data.currency + '.')
      return
    }
    const storedResult = toBaseCurrency(result, conversionRate)
    setData((d) => {
      const upsert = <T extends { id: string }>(items: T[], item: T): T[] =>
        items.some((i) => i.id === item.id) ? items.map((i) => i.id === item.id ? item : i) : [...items, item]
      switch (storedResult.kind) {
        case 'record': return { ...d, records: upsert(d.records, storedResult.item) }
        case 'goal': return { ...d, goals: upsert(d.goals, storedResult.item) }
        case 'saving': return { ...d, savings: upsert(d.savings, storedResult.item) }
        case 'trade': return { ...d, trades: upsert(d.trades, storedResult.item) }
      }
    })
    if ('date' in storedResult.item && !allDates) setMonth(storedResult.item.date.slice(0, 7))
    setCurrencyError('')
    setEditor(null)
  }
  const remove = (kind: FinanceEditorState['kind'], id: string) => {
    setData((d): FinanceData => {
      switch (kind) {
        case 'record': return { ...d, records: d.records.filter((r) => r.id !== id) }
        case 'goal': return d.savings.some((s) => s.goalId === id) ? d : { ...d, goals: d.goals.filter((g) => g.id !== id) }
        case 'saving': return { ...d, savings: d.savings.filter((s) => s.id !== id) }
        case 'trade': return { ...d, trades: d.trades.filter((t) => t.id !== id) }
      }
    })
  }
  const monthLabel = monthDate(month).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
  const year = month.slice(0, 4)
  const yearTotals = Array.from({ length: 12 }, (_, i) => {
    const key = year + '-' + String(i + 1).padStart(2, '0')
    return { key, label: monthDate(key).toLocaleDateString('en-GB', { month: 'short' }), ...recordTotals(data.records, key) }
  })
  const max = Math.max(1, ...yearTotals.flatMap((m) => [m.income, m.expenses]))
  const periodFilter = (
    <div className="flex flex-wrap items-center gap-3">
      <label className={muted}>Month
        <input type="month" value={month} onChange={(e) => { if (/^\d{4}-(0[1-9]|1[0-2])$/.test(e.target.value)) setMonth(e.target.value) }}
          className="ml-2 rounded-lg border border-navy/15 bg-ivory px-3 py-2 text-navy dark:border-white/15 dark:bg-navy dark:text-white" />
      </label>
      {(tab === 'Transactions' || tab === 'Forex journal') && <label className={muted + ' flex items-center gap-2'}>
        <input type="checkbox" checked={allDates} onChange={(e) => setAllDates(e.target.checked)} className="accent-emerald" /> All dates
      </label>}
    </div>
  )

  return (
    <div className="space-y-6">
      <header className="rounded-3xl bg-navy p-6 text-white sm:p-9">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold">Personal finances</p>
        <h1 className="mt-2 font-heading text-4xl font-bold sm:text-5xl">Financial Goals</h1>
        <p className="mt-2 text-sm text-white/75">Track income, expenses, savings milestones and your manual trading journal.</p>
      </header>
      {storageError && <p role="alert" className="rounded-lg bg-red-500/10 p-3 text-sm text-red-500">{storageError}</p>}
      <section className={panel}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><h2 className={heading}>Currency display</h2>
            <p className={muted + ' mt-1'}>Amounts stay stored in {data.currency}. Choose a display currency and the overview converts automatically.</p></div>
          <select aria-label="Currency display" value={currency} onChange={(e) => {
            const next = e.target.value as Currency
            setCurrency(next); setCurrencyError(''); setEditor(null)
            setData((d) => ({ ...d, displayCurrency: next }))
          }} className="rounded-lg border border-navy/15 bg-ivory px-3 py-2 text-navy dark:border-white/15 dark:bg-navy dark:text-white">
            {currencies.map((code) => <option key={code}>{code}</option>)}
          </select>
        </div>
        <p role="status" aria-live="polite" className={muted + ' mt-3'}>
          {currency === data.currency ? 'Showing amounts in ' + data.currency + '.'
            : referenceRate.loading ? 'Fetching a reference rate from ' + data.currency + ' to ' + currency + '…'
              : conversionRate === null ? referenceRate.error ?? 'Rate unavailable. Amounts remain in ' + data.currency + '.'
                : '1 ' + data.currency + ' = ' + Number(conversionRate.toPrecision(6)).toLocaleString('en') + ' ' + currency + ' · Rate date ' + referenceRate.date}
        </p>
        <p className="mt-1 text-xs text-muted dark:text-white/50">Reference rates via <a href="https://frankfurter.dev/" target="_blank" rel="noreferrer" className="underline underline-offset-2">Frankfurter</a> are indicative and may differ from the rate at your bank or exchange provider.</p>
        {currencyError && <p role="alert" className="mt-2 text-sm text-red-500">{currencyError}</p>}
        {conversionRate === null && !referenceRate.loading && currency !== data.currency && <button onClick={() => setRateRetry((n) => n + 1)} className={secondary + ' mt-2'}>Retry rate</button>}
      </section>
      <nav aria-label="Financial sections" className="flex flex-wrap gap-2">
        {tabs.map((t) => <button key={t} onClick={() => switchTab(t)} aria-pressed={tab === t} className={tab === t ? primary : secondary}>{t}</button>)}
      </nav>
      {editor && <FinanceEditor key={editor.kind + (editor.item?.id ?? 'new')} editor={editor} goals={data.goals}
        currency={currency} onSave={save} onCancel={() => setEditor(null)} />}
      {(tab === 'Overview' || tab === 'Transactions' || tab === 'Forex journal') && periodFilter}

      {tab === 'Overview' && <>
        <section className="space-y-3">
          <h2 className={heading}>{monthLabel} overview</h2>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { label: 'Income', value: totals.income, icon: ArrowDownLeft },
              { label: 'Expenses', value: totals.expenses, icon: ArrowUpRight },
              { label: 'Net income', value: totals.income - totals.expenses, icon: Wallet },
              { label: 'Savings recorded', value: savedInMonth, icon: CircleDollarSign },
            ].map(({ label, value, icon: Icon }) => <article key={label} className={panel}>
              <div className="flex items-center justify-between"><p className={muted}>{label}</p><Icon size={20} className="text-gold" /></div>
              <p className="mt-2 break-words font-heading text-2xl font-bold text-navy dark:text-white">{money(value)}</p>
            </article>)}
          </div>
          <p className="text-xs text-muted dark:text-white/60">Net income is income minus expenses. Savings and journal P/L are tracked separately.</p>
        </section>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => open({ kind: 'record' })} className={primary}><Plus size={16} /> Add financial record</button>
          <button onClick={() => open({ kind: 'goal' })} className={secondary}><Plus size={16} /> Add savings goal</button>
        </div>
        <section className={panel}>
          <h2 className={heading}>Income and expenses · {year}</h2>
          <div className="mt-3 flex gap-4 text-xs text-muted dark:text-white/60">
            <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-emerald" /> Income</span>
            <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-gold" /> Expenses</span>
          </div>
          <div className="mt-4 flex gap-1 sm:gap-3">
            {yearTotals.map((m) => <div key={m.key} className="min-w-0 flex-1 text-center">
              <div className="flex h-32 items-end justify-center gap-0.5 border-b border-navy/15 dark:border-white/15" role="img"
                aria-label={m.label + ': income ' + money(m.income) + ', expenses ' + money(m.expenses)}>
                <div className="w-2/5 rounded-t bg-emerald" style={{ height: m.income / max * 100 + '%' }} />
                <div className="w-2/5 rounded-t bg-gold" style={{ height: m.expenses / max * 100 + '%' }} />
              </div>
              <button onClick={() => setMonth(m.key)} title={m.label} aria-label={'Show ' + m.label}
                className={'mt-1 cursor-pointer text-[10px] sm:text-xs ' + (month === m.key ? 'font-bold text-emerald' : 'text-muted dark:text-white/60')}>{m.label.slice(0, 1)}<span className="hidden sm:inline">{m.label.slice(1)}</span></button>
            </div>)}
          </div>
        </section>
        <section className={panel}>
          <h2 className={heading}>Savings milestones</h2>
          {!data.goals.length && <p className={muted + ' mt-2'}>Create a savings goal to track its milestones.</p>}
          <div className="mt-3 grid gap-3 lg:grid-cols-2">
            {data.goals.map((g) => {
              const saved = savingsTotal(data.savings, g.id)
              const percent = Math.round(saved / g.target * 100)
              return <div key={g.id} className="rounded-xl bg-ivory p-4 dark:bg-white/5">
                <p className="break-words font-semibold text-navy dark:text-white">{g.name}</p>
                <p className={muted + ' mt-1'}>{money(saved)} of {money(g.target)} · {percent}%</p>
                <div role="progressbar" aria-label={g.name + ' savings progress'} aria-valuenow={Math.min(100, percent)} aria-valuemin={0} aria-valuemax={100}
                  className="mt-3 h-2 overflow-hidden rounded-full bg-navy/10 dark:bg-white/10">
                  <div className="h-full bg-emerald" style={{ width: Math.min(100, percent) + '%' }} />
                </div>
                <p className="mt-2 text-xs text-muted dark:text-white/60">Milestones {[25, 50, 75, 100].map((n) => <span key={n}
                  className={'ml-1 rounded px-1 ' + (percent >= n ? 'bg-emerald text-white' : 'bg-navy/5 dark:bg-white/10')}>{n}%</span>)}</p>
              </div>
            })}
          </div>
          <button onClick={() => switchTab('Savings goals')} className={secondary + ' mt-3'}>Manage savings goals</button>
        </section>
      </>}

      {tab === 'Transactions' && <section className={panel + ' space-y-3'}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className={heading}>Income and expenses</h2>
          <button onClick={() => open({ kind: 'record' })} className={primary}><Plus size={16} /> Add record</button>
        </div>
        {!records.length && <p className={muted}>No financial records for this view.</p>}
        {records.map((r) => <article key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-ivory p-4 dark:bg-white/5">
          <div className="min-w-0"><p className="break-words font-medium text-navy dark:text-white">{r.title}</p>
            <p className={muted}>{r.date} · {r.type}{r.category ? ' · ' + r.category : ''}</p></div>
          <p className="font-semibold text-navy dark:text-white">{money(r.amount)}</p>
          <div className="flex flex-wrap gap-2"><button onClick={() => open({ kind: 'record', item: r })} className={secondary}><Pencil size={15} /> Edit</button>
            <RemoveButton onRemove={() => remove('record', r.id)} /></div>
        </article>)}
      </section>}

      {tab === 'Savings goals' && <>
        <section className={panel + ' space-y-3'}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className={heading}>Savings goals</h2>
            <button onClick={() => open({ kind: 'goal' })} className={primary}><Plus size={16} /> Add savings goal</button>
          </div>
          {!data.goals.length && <p className={muted}>Add a target to start recording savings.</p>}
          {data.goals.map((g) => {
            const saved = savingsTotal(data.savings, g.id)
            const percent = Math.round(saved / g.target * 100)
            const hasEntries = data.savings.some((s) => s.goalId === g.id)
            return <article key={g.id} className="space-y-2 rounded-xl bg-ivory p-4 dark:bg-white/5">
              <h3 className="font-semibold text-navy dark:text-white">{g.name}</h3>
              <p className={muted}>{money(saved)} of {money(g.target)} · {percent}%{g.deadline ? ' · Target ' + g.deadline : ''}</p>
              <div role="progressbar" aria-label={g.name + ' progress'} aria-valuenow={Math.min(100, percent)} aria-valuemin={0} aria-valuemax={100}
                className="h-2 overflow-hidden rounded-full bg-navy/10 dark:bg-white/10"><div className="h-full bg-emerald" style={{ width: Math.min(100, percent) + '%' }} /></div>
              <div className="flex flex-wrap gap-2">
                <button onClick={() => open({ kind: 'saving', goalId: g.id })} className={primary}>Record savings</button>
                <button onClick={() => open({ kind: 'goal', item: g })} className={secondary}><Pencil size={15} /> Edit</button>
                <RemoveButton disabled={hasEntries} onRemove={() => remove('goal', g.id)} />
              </div>
              {hasEntries && <p className="text-xs text-muted dark:text-white/60">Remove or move contributions before removing this goal.</p>}
            </article>
          })}
        </section>
        <section className={panel + ' space-y-3'}>
          <h2 className={heading}>Savings contributions</h2>
          {!data.savings.length && <p className={muted}>No contributions recorded yet.</p>}
          {[...data.savings].sort((a, b) => b.date.localeCompare(a.date)).map((s) => <article key={s.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-ivory p-4 dark:bg-white/5">
            <div><p className="font-medium text-navy dark:text-white">{data.goals.find((g) => g.id === s.goalId)?.name ?? 'Unknown goal'} · {money(s.amount)}</p>
              <p className={muted}>{s.date}{s.note ? ' · ' + s.note : ''}</p></div>
            <div className="flex flex-wrap gap-2"><button onClick={() => open({ kind: 'saving', item: s })} className={secondary}><Pencil size={15} /> Edit</button>
              <RemoveButton onRemove={() => remove('saving', s.id)} /></div>
          </article>)}
        </section>
      </>}

      {tab === 'Forex journal' && <section className={panel + ' space-y-3'}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className={heading}>Forex trading journal</h2>
          <button onClick={() => open({ kind: 'trade' })} className={primary}><Plus size={16} /> Add trade entry</button>
        </div>
        <p className={muted}>Record your own trade details. Journal results do not change your income or expense records.</p>
        {!trades.length && <p className={muted}>No trade entries for this view.</p>}
        {trades.map((t) => <article key={t.id} className="space-y-2 rounded-xl bg-ivory p-4 dark:bg-white/5">
          <div className="flex flex-wrap justify-between gap-2"><h3 className="font-semibold text-navy dark:text-white">{t.market} · {t.strategy}</h3>
            <span className="font-semibold text-navy dark:text-white">P/L {money(t.pnl)}</span></div>
          <p className={muted}>{t.date} · {t.session} · RR {t.rr} · TF {t.timeframe}</p>
          <p className="whitespace-pre-wrap break-words text-sm text-navy dark:text-white">Execution · {t.execution}</p>
          <div className="flex flex-wrap gap-2"><button onClick={() => open({ kind: 'trade', item: t })} className={secondary}><Pencil size={15} /> Edit</button>
            <RemoveButton onRemove={() => remove('trade', t.id)} /></div>
        </article>)}
      </section>}

      <p role="status" className="text-xs text-muted dark:text-white/60">{storageError ? 'Not saved' : 'Changes save automatically in this browser'}</p>
    </div>
  )
}