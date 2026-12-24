import { useEffect, useState } from 'react'
import type { Currency } from './financeData'
import { getReferenceRate } from './exchangeRates'

type Snapshot = { key: string; rate: number | null; date: string | null; loading: boolean; error: string | null }
const empty: Snapshot = { key: '', rate: null, date: null, loading: false, error: null }

export function useExchangeRate(base: Currency, quote: Currency, retry = 0) {
  const key = base + '/' + quote
  const [snapshot, setSnapshot] = useState<Snapshot>(empty)

  useEffect(() => {
    if (base === quote) {
      setSnapshot({ key, rate: 1, date: null, loading: false, error: null })
      return
    }

    const controller = new AbortController()
    const timer = window.setTimeout(() => controller.abort(), 12000)
    setSnapshot({ key, rate: null, date: null, loading: true, error: null })

    getReferenceRate(base, quote, controller.signal)
      .then((result) => setSnapshot({ key, rate: result.rate, date: result.date, loading: false, error: null }))
      .catch(() => {
        if (!controller.signal.aborted) {
          setSnapshot({ key, rate: null, date: null, loading: false, error: 'The reference rate could not be loaded. Values remain in ' + base + '.' })
        } else {
          setSnapshot((current) => current.key === key && current.loading
            ? { key, rate: null, date: null, loading: false, error: 'The reference-rate request timed out. Values remain in ' + base + '.' }
            : current)
        }
      })
      .finally(() => window.clearTimeout(timer))

    return () => { window.clearTimeout(timer); controller.abort() }
  }, [base, quote, key, retry])

  return snapshot.key === key ? snapshot : {
    key, rate: null, date: null, loading: base !== quote, error: null,
  }
}
