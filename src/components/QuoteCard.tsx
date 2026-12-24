import { useEffect, useState, type FormEvent } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Heart, Plus, Quote, RefreshCw } from 'lucide-react'

const starters = [
  'Small steps taken daily become great distances.',
  'Discipline is keeping the promise after the excitement fades.',
  'Plan with clarity, then act with courage.',
  'Progress grows where attention goes.',
  'Finish what matters before chasing what is new.',
]

function useSavedList(key: string) {
  const [list, setList] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(key) ?? '[]')
    } catch {
      return []
    }
  })
  useEffect(() => localStorage.setItem(key, JSON.stringify(list)), [key, list])
  return [list, setList] as const
}

export default function QuoteCard() {
  const [own, setOwn] = useSavedList('myQuotes')
  const [favourites, setFavourites] = useSavedList('favouriteQuotes')
  const [index, setIndex] = useState(() => Math.floor(Date.now() / 86400000))
  const [draft, setDraft] = useState('')
  const [showFavourites, setShowFavourites] = useState(false)

  const quotes = [...starters, ...own]
  const quote = quotes[index % quotes.length]
  const isFavourite = favourites.includes(quote)

  const toggleFavourite = () =>
    setFavourites(isFavourite ? favourites.filter((q) => q !== quote) : [...favourites, quote])

  const addQuote = (e: FormEvent) => {
    e.preventDefault()
    const text = draft.trim()
    if (!text || quotes.includes(text)) return
    setOwn([...own, text])
    setIndex(quotes.length)
    setDraft('')
  }

  const button =
    'flex cursor-pointer items-center gap-2 rounded-lg border border-gold/40 px-3 py-2 text-sm text-gold transition-colors hover:bg-gold/10'

  return (
    <section className="dashboard-quote" data-visual="journal">
      <Quote size={36} className="text-gold" aria-hidden="true" />

      <AnimatePresence mode="wait">
        <motion.blockquote
          key={quote}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          className="mt-4 font-heading text-2xl"
        >
          {quote}
        </motion.blockquote>
      </AnimatePresence>
      <p className="mt-2 text-xs uppercase tracking-widest text-gold">Your daily reminder</p>

      <div className="mt-6 flex flex-wrap gap-2">
        <button className={button} onClick={() => setIndex(index + 1)}>
          <RefreshCw size={16} /> New quote
        </button>
        <button className={button} onClick={toggleFavourite} aria-pressed={isFavourite}>
          <Heart size={16} fill={isFavourite ? 'currentColor' : 'none'} />
          {isFavourite ? 'Saved' : 'Save'}
        </button>
        <button className={button} onClick={() => setShowFavourites(!showFavourites)}>
          Favourites ({favourites.length})
        </button>
      </div>

      {showFavourites && (
        <ul className="mt-4 space-y-2 text-sm text-white/80">
          {favourites.length === 0 && <li>No favourites yet.</li>}
          {favourites.map((q) => <li key={q}>• {q}</li>)}
        </ul>
      )}

      <form onSubmit={addQuote} className="mt-4 flex gap-2">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          maxLength={200}
          placeholder="Add your own quote or verse"
          aria-label="Your own quote"
          className="min-w-0 flex-1 rounded-lg bg-white/10 px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-gold"
        />
        <button type="submit" className={button}>
          <Plus size={16} /> Add
        </button>
      </form>
    </section>
  )
}