import type { Currency } from './financeData'

export type ReferenceRate = { base: Currency; quote: Currency; rate: number; date: string }

const cache = new Map<string, { value: ReferenceRate; expires: number }>()
const cacheLifetime = 60 * 60 * 1000

export async function getReferenceRate(base: Currency, quote: Currency, signal?: AbortSignal): Promise<ReferenceRate> {
  if (base === quote) return { base, quote, rate: 1, date: new Date().toISOString().slice(0, 10) }
  const key = base + '/' + quote
  const cached = cache.get(key)
  if (cached && cached.expires > Date.now()) return cached.value

  const response = await fetch('https://api.frankfurter.dev/v2/rate/' + base.toLowerCase() + '/' + quote.toLowerCase(), { signal })
  if (!response.ok) throw new Error('The exchange-rate service returned an error.')
  const value: unknown = await response.json()
  if (!value || typeof value !== 'object') throw new Error('The exchange-rate response was invalid.')
  const row = value as Record<string, unknown>
  if (row.base !== base || row.quote !== quote || typeof row.rate !== 'number' || !Number.isFinite(row.rate) ||
      row.rate <= 0 || typeof row.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(row.date)) {
    throw new Error('No reference rate is available for this currency pair.')
  }

  const result: ReferenceRate = { base, quote, rate: row.rate, date: row.date }
  cache.set(key, { value: result, expires: Date.now() + cacheLifetime })
  return result
}

export function convertMinorUnits(amount: number, rate: number) {
  return Math.round(amount * rate)
}
