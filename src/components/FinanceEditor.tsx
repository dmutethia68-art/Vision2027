import { useState, type FormEvent, type ReactNode } from 'react'
import { amountInput, financeId, parseAmount, type Currency, type FinancialRecord, type SavingsEntry, type SavingsGoal, type TradeEntry } from './financeData'
import { dateKey } from './monthlyPlannerData'

export type FinanceEditorState =
  | { kind: 'record'; item?: FinancialRecord }
  | { kind: 'goal'; item?: SavingsGoal }
  | { kind: 'saving'; item?: SavingsEntry; goalId?: string }
  | { kind: 'trade'; item?: TradeEntry }

export type FinanceResult =
  | { kind: 'record'; item: FinancialRecord }
  | { kind: 'goal'; item: SavingsGoal }
  | { kind: 'saving'; item: SavingsEntry }
  | { kind: 'trade'; item: TradeEntry }

const field = 'mt-1 w-full rounded-lg border border-navy/15 bg-ivory px-3 py-2 text-navy dark:border-white/15 dark:bg-navy dark:text-white'
const primary = 'inline-flex cursor-pointer items-center justify-center rounded-lg bg-emerald px-4 py-2 text-sm font-medium text-white'
const secondary = 'inline-flex cursor-pointer items-center justify-center rounded-lg border border-navy/15 px-4 py-2 text-sm font-medium text-navy dark:border-white/20 dark:text-white'

type Draft = {
  id: string; date: string; type: 'Income' | 'Expense'; title: string; category: string
  amount: string; deadline: string; goalId: string; note: string; strategy: string
  market: string; session: string; pnl: string; rr: string; timeframe: string; execution: string
}

function makeDraft(editor: FinanceEditorState, goals: SavingsGoal[]): Draft {
  const draft: Draft = {
    id: editor.item?.id ?? financeId(), date: dateKey(new Date()), type: 'Expense', title: '', category: '',
    amount: '', deadline: '', goalId: editor.kind === 'saving' ? editor.goalId ?? goals[0]?.id ?? '' : '',
    note: '', strategy: '', market: '', session: '', pnl: '', rr: '', timeframe: '', execution: '',
  }
  if (editor.kind === 'record' && editor.item) {
    const r = editor.item
    return { ...draft, date: r.date, type: r.type, title: r.title, category: r.category, amount: amountInput(r.amount) }
  }
  if (editor.kind === 'goal' && editor.item) {
    const g = editor.item
    return { ...draft, title: g.name, amount: amountInput(g.target), deadline: g.deadline }
  }
  if (editor.kind === 'saving' && editor.item) {
    const s = editor.item
    return { ...draft, date: s.date, goalId: s.goalId, amount: amountInput(s.amount), note: s.note }
  }
  if (editor.kind === 'trade' && editor.item) {
    const t = editor.item
    return { ...draft, date: t.date, strategy: t.strategy, market: t.market, session: t.session,
      pnl: amountInput(t.pnl), rr: t.rr, timeframe: t.timeframe, execution: t.execution }
  }
  return draft
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block text-sm font-medium text-navy dark:text-white">{label}{children}</label>
}

export default function FinanceEditor({ editor, goals, currency, onSave, onCancel }: {
  editor: FinanceEditorState; goals: SavingsGoal[]; currency: Currency
  onSave: (result: FinanceResult) => void; onCancel: () => void
}) {
  const [draft, setDraft] = useState(() => makeDraft(editor, goals))
  const [error, setError] = useState('')
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }))
  const text = (key: keyof Draft, label: string, required = true) => (
    <Field label={label}>
      <input required={required} maxLength={160} value={draft[key]} onChange={(e) => set(key, e.target.value as never)} className={field} />
    </Field>
  )
  const date = (key: 'date' | 'deadline', label: string, required = true) => (
    <Field label={label}><input type="date" required={required} value={draft[key]} onChange={(e) => set(key, e.target.value)} className={field} /></Field>
  )
  const amount = (key: 'amount' | 'pnl', label: string) => (
    <Field label={label}><input required inputMode="decimal" value={draft[key]} onChange={(e) => set(key, e.target.value)} placeholder="0.00" className={field} /></Field>
  )
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (editor.kind === 'trade') {
      const pnl = parseAmount(draft.pnl, true)
      if (pnl === null || ![draft.strategy, draft.market, draft.session, draft.rr, draft.timeframe, draft.execution].every((s) => s.trim())) {
        setError('Complete every trade field and enter a valid profit or loss amount.'); return
      }
      onSave({ kind: 'trade', item: { id: draft.id, date: draft.date, strategy: draft.strategy.trim(), market: draft.market.trim(),
        session: draft.session.trim(), pnl, rr: draft.rr.trim(), timeframe: draft.timeframe.trim(), execution: draft.execution.trim() } })
      return
    }
    const value = parseAmount(draft.amount)
    if (value === null || value <= 0) { setError('Enter a positive amount with up to two decimal places.'); return }
    if (editor.kind === 'record') {
      if (!draft.title.trim()) { setError('Enter a description.'); return }
      onSave({ kind: 'record', item: { id: draft.id, date: draft.date, type: draft.type, title: draft.title.trim(), category: draft.category.trim(), amount: value } })
    } else if (editor.kind === 'goal') {
      if (!draft.title.trim()) { setError('Enter a savings goal name.'); return }
      onSave({ kind: 'goal', item: { id: draft.id, name: draft.title.trim(), target: value, deadline: draft.deadline } })
    } else {
      if (!goals.some((g) => g.id === draft.goalId)) { setError('Choose a savings goal.'); return }
      onSave({ kind: 'saving', item: { id: draft.id, goalId: draft.goalId, date: draft.date, amount: value, note: draft.note.trim() } })
    }
  }
  const label = { record: 'financial record', goal: 'savings goal', saving: 'savings contribution', trade: 'trade entry' }[editor.kind]
  return (
    <form onSubmit={submit} className="space-y-4 rounded-2xl border border-gold/50 bg-white p-5 dark:bg-white/5 sm:p-6">
      <h2 className="font-heading text-2xl font-bold text-navy dark:text-white">{editor.item ? 'Edit' : 'Add'} {label}</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        {editor.kind === 'record' && <>
          <Field label="Type"><select value={draft.type} onChange={(e) => set('type', e.target.value as Draft['type'])} className={field}><option>Income</option><option>Expense</option></select></Field>
          {date('date', 'Date')}{text('title', 'Description')}{text('category', 'Category (optional)', false)}{amount('amount', 'Amount (' + currency + ')')}
        </>}
        {editor.kind === 'goal' && <>
          {text('title', 'Goal name')}{amount('amount', 'Savings target (' + currency + ')')}{date('deadline', 'Target date (optional)', false)}
        </>}
        {editor.kind === 'saving' && <>
          <Field label="Savings goal"><select required value={draft.goalId} onChange={(e) => set('goalId', e.target.value)} className={field}>
            <option value="">Choose a goal</option>{goals.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select></Field>
          {date('date', 'Date')}{amount('amount', 'Amount saved (' + currency + ')')}{text('note', 'Note (optional)', false)}
        </>}
        {editor.kind === 'trade' && <>
          {date('date', 'Date')}{text('strategy', 'Strategy')}{text('market', 'Market')}{text('session', 'Session')}
          {amount('pnl', 'Profit / loss (' + currency + ', use a minus sign for loss)')}
          {text('rr', 'Risk-to-reward (RR)')}{text('timeframe', 'Timeframe (TF)')}{text('execution', 'Execution')}
        </>}
      </div>
      {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
      <div className="flex gap-2"><button className={primary}>Save {label}</button><button type="button" onClick={onCancel} className={secondary}>Cancel</button></div>
    </form>
  )
}