import { useEffect, useState } from 'react'
import { AnimatePresence, LayoutGroup, motion } from 'framer-motion'
import { Compass, Menu } from 'lucide-react'
import Sidebar from './Sidebar'

type Props = { active: string; onSelect: (page: string) => void }

export default function MobileNav({ active, onSelect }: Props) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const close = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [])

  const select = (page: string) => {
    onSelect(page)
    setOpen(false)
    window.scrollTo(0, 0)
  }

  return (
    <div className="md:hidden">
      <div className="mobile-brand-bar flex items-center gap-3 px-4 py-2">
        <button onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open} className="p-2 text-white">
          <Menu size={22} />
        </button>
        <span className="app-brand-mark"><Compass size={22} className="text-gold" /></span>
        <div><p className="font-heading text-sm font-bold text-white">2027 VISION</p><p className="text-[9px] uppercase tracking-widest text-gold">Personal planner</p></div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-50 flex"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <LayoutGroup id="mobile">
              <Sidebar active={active} collapsed={false} onSelect={select} onToggle={() => setOpen(false)} />
            </LayoutGroup>
            <button aria-label="Close menu" onClick={() => setOpen(false)} className="flex-1 bg-black/50" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}