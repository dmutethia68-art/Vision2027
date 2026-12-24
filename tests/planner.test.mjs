import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'

let server, monthly, weekly, daily, finance, exchange, habits, bucket, journal, yearly, backup
before(async () => {
  server = await createServer({
    configFile: false, appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false },
    optimizeDeps: { noDiscovery: true, include: [] },
  })
  const load = (name) => server.ssrLoadModule('/src/components/' + name + '.ts')
  ;[monthly, weekly, daily, finance, exchange, habits, bucket, journal, yearly, backup] = await Promise.all(
    ['monthlyPlannerData', 'weeklyPlannerData', 'dailyPlannerData', 'financeData', 'exchangeRates', 'habitStats',
      'bucketData', 'journalData', 'yearlyProgressData', 'backupFormat'].map(load))
})
after(async () => { if (server) await server.close() })

test('calendar handles leap years and weeks crossing a year boundary', () => {
  const feb = monthly.calendarDays('2028-02')
  assert.equal(feb.filter((d) => d.inMonth).length, 29)
  assert.equal(feb.length % 7, 0)
  assert.equal(weekly.weekStart(new Date(2027, 0, 1, 12)), '2026-12-28')
  assert.deepEqual(weekly.weekDays('2026-12-28').slice(-1), ['2027-01-03'])
  assert.equal(daily.shiftDay('2028-02-28', 1), '2028-02-29')
  assert.equal(monthly.shiftMonth('2027-12', 1), '2028-01')
})

test('money uses integer hundredths and separates income from expenses', () => {
  assert.equal(finance.parseAmount('0.10'), 10)
  assert.equal(finance.parseAmount('12.34'), 1234)
  assert.equal(finance.parseAmount('1.234'), null)
  assert.equal(finance.parseAmount('-1.50'), null)
  assert.equal(finance.parseAmount('-1.50', true), -150)
  assert.deepEqual(finance.recordTotals([
    { date: '2027-01-01', type: 'Income', amount: 1010 },
    { date: '2027-01-02', type: 'Expense', amount: 105 },
    { date: '2027-02-01', type: 'Income', amount: 100 },
  ], '2027-01'), { income: 1010, expenses: 105 })
})

test('currency conversion fetches a dated reference rate and converts stored hundredths', async () => {
  assert.equal(exchange.convertMinorUnits(10000, 130.01), 1300100)
  assert.equal(exchange.convertMinorUnits(-1250, 0.92), -1150)
  const previousFetch = globalThis.fetch
  globalThis.fetch = async (url) => {
    assert.equal(String(url), 'https://api.frankfurter.dev/v2/rate/usd/kes')
    return { ok: true, json: async () => ({ base: 'USD', quote: 'KES', rate: 130.01, date: '2026-12-24' }) }
  }
  try {
    const result = await exchange.getReferenceRate('USD', 'KES')
    assert.equal(result.rate, 130.01)
    assert.equal(result.date, '2026-12-24')
  } finally { globalThis.fetch = previousFetch }
})

test('habit streaks and period totals exclude future checks', () => {
  const log = { '2027-01-01': ['Read'], '2027-01-02': ['Read', 'Walk'], '2027-01-03': ['Read'], '2027-01-05': ['Read'] }
  assert.deepEqual(habits.streakStats(log, ['Read', 'Walk'], '2027-01-03'), { current: 3, best: 3 })
  assert.deepEqual(habits.habitPeriodStats(['2027-01-01', '2027-01-02', '2027-01-05'], ['Read', 'Walk'], log, '2027-01-03'),
    { checks: 3, possible: 4, percent: 75 })
})

test('bucket completion can be reversed and reflections require content', () => {
  const item = bucket.newBucketItem()
  const completed = bucket.toggleBucketItem(item, '2027-04-01')
  assert.equal(completed.completedDate, '2027-04-01')
  assert.equal(bucket.toggleBucketItem(completed).completedDate, null)
  assert.deepEqual(bucket.bucketProgress([item, completed]), { completed: 1, remaining: 1, percent: 50 })
  const entry = journal.newReflection()
  assert.equal(journal.hasReflection(entry), false)
  const saved = journal.prepareReflection({ ...entry, wins: '  Finished a project  ' })
  assert.equal(saved.wins, 'Finished a project')
  assert.equal(journal.isJournalEntry(saved), true)
  assert.equal(journal.hasReflection(saved), true)
})

test('annual totals respect dates, archived reflections and category boundaries', () => {
  const goals = [
    { deadline: '2027-01-01', category: 'a', done: true },
    { deadline: '2027-02-01', category: 'unknown', done: false },
    { deadline: '2026-12-31', category: 'a', done: true },
  ]
  const result = yearly.summarizeYear(2027, goals, [{ id: 'a', name: 'A', color: '#000000', description: '' }],
    { '2027-01-01': ['Read', 'Read'], '2026-12-31': ['Read'] },
    { currency: 'USD', records: [{ date: '2027-01-01', type: 'Income', amount: 1000 },
      { date: '2027-02-01', type: 'Expense', amount: 250 }], savings: [{ date: '2027-02-01', amount: 100 }], goals: [], trades: [] },
    [{ date: '2027-01-01', archivedAt: null }, { date: '2027-01-02', archivedAt: '2027-01-03' }],
    [{ completedDate: '2027-02-01' }, { completedDate: '2026-01-01' }])
  assert.deepEqual(result.goals, { total: 2, completed: 1, percent: 50 })
  assert.deepEqual(result.habits, { days: 1, checks: 1 })
  assert.deepEqual(result.finance, { income: 1000, expenses: 250, net: 750, savings: 100 })
  assert.equal(result.reflections, 1)
  assert.equal(result.bucketCompleted, 1)
  assert.equal(result.categoryRows[1].name, 'Uncategorised')
  assert.equal(result.months[1].goals, 1)
})

test('backup preserves image bytes and validates planner sections', async () => {
  const board = { sections: [{ id: 's', name: 'Dreams' }],
    items: [{ id: 'i', sectionId: 's', kind: 'image', text: '', image: new Blob([Uint8Array.of(1, 2, 3)], { type: 'image/png' }) }] }
  const encoded = await backup.encodeBoard(board)
  const data = { format: 'vision-2027-backup', version: 1, exportedAt: new Date().toISOString(),
    local: { goals: '[]', theme: 'dark', 'dailyPlan-2027-01-01': JSON.stringify(daily.emptyDay()) }, board: encoded }
  assert.equal(backup.validateBackup(data), data)
  const decoded = backup.decodeBoard(encoded)
  assert.deepEqual([...new Uint8Array(await decoded.items[0].image.arrayBuffer())], [1, 2, 3])
  assert.throws(() => backup.validateBackup({ ...data, local: { unrelated: 'value' } }))
  assert.throws(() => backup.validateBackup({ ...data, local: { goals: '{}' } }))
  assert.throws(() => backup.validateBackup({ ...data, board: { ...encoded, items: [{ ...encoded.items[0], sectionId: 'missing' }] } }))
  const financeValue = { currency: 'USD', displayCurrency: 'KES', records: [], goals: [], savings: [], trades: [] }
  assert.doesNotThrow(() => backup.validateBackup({ ...data, local: {
    ...data.local, 'financialGoals-2027': JSON.stringify(financeValue),
  } }))
  assert.throws(() => backup.validateBackup({ ...data, local: {
    ...data.local, 'financialGoals-2027': JSON.stringify({ ...financeValue, displayCurrency: 'JPY' }),
  } }))
})


