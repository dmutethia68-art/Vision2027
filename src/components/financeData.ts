export const currencies = ['USD', 'KES', 'EUR', 'GBP', 'UGX', 'TZS', 'ZAR', 'NGN', 'INR', 'CAD', 'AUD'] as const
export type Currency = (typeof currencies)[number]
export type FinancialRecord = { id: string; date: string; type: 'Income' | 'Expense'; title: string; category: string; amount: number }
export type SavingsGoal = { id: string; name: string; target: number; deadline: string }
export type SavingsEntry = { id: string; goalId: string; date: string; amount: number; note: string }
export type TradeEntry = {
  id: string; date: string; strategy: string; market: string; session: string
  pnl: number; rr: string; timeframe: string; execution: string
}
export type FinanceData = {
  currency: Currency
  records: FinancialRecord[]
  goals: SavingsGoal[]
  savings: SavingsEntry[]
  trades: TradeEntry[]
  displayCurrency?: Currency
}

export function emptyFinance(): FinanceData {
  return { currency: 'USD', displayCurrency: 'USD', records: [], goals: [], savings: [], trades: [] }
}

export function loadFinance(): FinanceData {
  try {
    const saved = JSON.parse(localStorage.getItem('financialGoals-2027') ?? 'null') as Partial<FinanceData> | null
    if (!saved || !Array.isArray(saved.records) || !Array.isArray(saved.goals) ||
        !Array.isArray(saved.savings) || !Array.isArray(saved.trades)) return emptyFinance()
    const currency = currencies.includes(saved.currency as Currency) ? saved.currency as Currency : 'USD'
    return { ...saved, currency, displayCurrency: currencies.includes(saved.displayCurrency as Currency)
      ? saved.displayCurrency as Currency : currency } as FinanceData
  } catch { return emptyFinance() }
}

export function saveFinance(data: FinanceData) {
  localStorage.setItem('financialGoals-2027', JSON.stringify(data))
}

// Store amounts as whole hundredths to keep sums consistent.
export function parseAmount(value: string, signed = false): number | null {
  const text = value.trim()
  if (!/^-?\d+(\.\d{1,2})?$/.test(text) || (!signed && text.startsWith('-'))) return null
  const negative = text.startsWith('-')
  const [whole, fraction = ''] = text.replace('-', '').split('.')
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'))
  if (!Number.isSafeInteger(cents)) return null
  return negative ? -cents : cents
}

export function amountInput(cents: number) { return (cents / 100).toFixed(2) }

export function formatMoney(cents: number, currency: Currency) {
  return new Intl.NumberFormat('en', { style: 'currency', currency, currencyDisplay: 'code', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(cents / 100)
}

export function financeId() { return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2) }

export function savingsTotal(entries: SavingsEntry[], goalId: string) {
  return entries.filter((e) => e.goalId === goalId).reduce((sum, e) => sum + e.amount, 0)
}

export function recordTotals(records: FinancialRecord[], month: string) {
  return records.filter((r) => r.date.startsWith(month)).reduce((totals, r) => {
    totals[r.type === 'Income' ? 'income' : 'expenses'] += r.amount
    return totals
  }, { income: 0, expenses: 0 })
}