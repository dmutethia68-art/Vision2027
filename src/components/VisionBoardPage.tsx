import { useEffect, useState, type Dispatch, type FormEvent, type SetStateAction } from 'react'
import { ArrowDown, ArrowUp, ImagePlus, Pencil, Plus, Quote, Save, Settings2, Trash2, Type } from 'lucide-react'
import { boardId, type BoardItem, type BoardSection, type VisionBoard } from './visionBoardData'

type Props = {
  board: VisionBoard
  setBoard: Dispatch<SetStateAction<VisionBoard>>
  loading: boolean
  ready: boolean
  saving: boolean
  dirty: boolean
  error: string
  save: () => Promise<void>
  retry: () => void
}

const field = 'mt-1 w-full rounded-lg border border-navy/15 bg-ivory px-3 py-2 text-navy dark:border-white/15 dark:bg-navy dark:text-white'
const primary = 'inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-emerald px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50'
const secondary = 'inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-navy/15 px-3 py-2 text-sm font-medium text-navy hover:border-gold dark:border-white/20 dark:text-white disabled:cursor-not-allowed disabled:opacity-40'

function BoardImage({ image, alt }: { image: Blob; alt: string }) {
  const [url, setUrl] = useState('')
  useEffect(() => {
    const next = URL.createObjectURL(image)
    setUrl(next)
    return () => URL.revokeObjectURL(next)
  }, [image])
  return url ? <img src={url} alt={alt} className="h-56 w-full object-cover sm:h-64" /> : <div className="h-56 bg-navy/5" />
}

function ItemEditor({ item, kind, sectionId, sections, onApply, onCancel }: {
  item: BoardItem | null
  kind: 'text' | 'quote' | 'image'
  sectionId: string
  sections: BoardSection[]
  onApply: (item: BoardItem) => void
  onCancel: () => void
}) {
  const [draft, setDraft] = useState<BoardItem>(() => item ?? { id: boardId(), kind, sectionId, text: '' })
  const [error, setError] = useState('')
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (draft.kind !== 'image' && !draft.text.trim()) return
    onApply({ ...draft, text: draft.text.trim() })
  }
  return (
    <form onSubmit={submit} className="grid gap-4 rounded-2xl border border-gold/50 bg-white p-5 dark:bg-white/5">
      <h2 className="font-heading text-2xl font-bold text-navy dark:text-white">
        {item ? 'Edit board card' : draft.kind === 'quote' ? 'Add a quote' : 'Add a text card'}
      </h2>
      <label className="text-sm text-navy dark:text-white">
        {draft.kind === 'image' ? 'Caption' : draft.kind === 'quote' ? 'Quote and attribution' : 'Text'}
        <textarea autoFocus rows={3} required={draft.kind !== 'image'} maxLength={1000}
          value={draft.text} onChange={(e) => setDraft({ ...draft, text: e.target.value })} className={field} />
      </label>
      <label className="text-sm text-navy dark:text-white">Section
        <select value={draft.sectionId} onChange={(e) => setDraft({ ...draft, sectionId: e.target.value })} className={field}>
          {sections.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </label>
      {draft.kind === 'image' && (
        <label className="text-sm text-navy dark:text-white">Replace image (optional)
          <input type="file" accept="image/*" className="mt-2 block max-w-full text-sm"
            onChange={(e) => {
              const file = e.currentTarget.files?.[0]
              if (!file) return
              if (!file.type.startsWith('image/')) { setError('Choose an image file.'); e.currentTarget.value = ''; return }
              setError('')
              setDraft({ ...draft, image: file, imageName: file.name })
            }} />
          <span className="mt-1 block text-xs text-muted dark:text-white/60">{draft.imageName}</span>
        </label>
      )}
      {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" className={primary}>Apply card changes</button>
        <button type="button" onClick={onCancel} className={secondary}>Cancel</button>
      </div>
    </form>
  )
}

export default function VisionBoardPage({ board, setBoard, loading, ready, saving, dirty, error, save, retry }: Props) {
  const [filter, setFilter] = useState('all')
  const [uploadSection, setUploadSection] = useState(board.sections[0]?.id ?? '')
  const [editor, setEditor] = useState<{ item: BoardItem | null; kind: BoardItem['kind'] } | null>(null)
  const [manage, setManage] = useState(false)
  const [sectionEdit, setSectionEdit] = useState<BoardSection | null>(null)
  const [sectionError, setSectionError] = useState('')
  const [uploadError, setUploadError] = useState('')
  const [deleting, setDeleting] = useState<string | null>(null)

  const activeUploadSection = board.sections.some((s) => s.id === uploadSection) ? uploadSection : board.sections[0]?.id ?? ''
  const targetSection = filter !== 'all' ? filter : activeUploadSection
  const scrollToEditor = () => window.scrollTo({ top: 0, behavior: 'smooth' })
  const openEditor = (kind: BoardItem['kind'], item: BoardItem | null = null) => {
    setEditor({ item, kind })
    scrollToEditor()
  }
  const applyItem = (item: BoardItem) => {
    setBoard((b) => ({ ...b, items: b.items.some((i) => i.id === item.id)
      ? b.items.map((i) => i.id === item.id ? item : i) : [...b.items, item] }))
    setEditor(null)
  }
  const addImages = (files: FileList | null) => {
    if (!files) return
    const images = Array.from(files).filter((f) => f.type.startsWith('image/'))
    setUploadError(images.length !== files.length ? 'Only image files were added.' : '')
    if (!images.length) return
    const items: BoardItem[] = images.map((file) => ({
      id: boardId(), sectionId: targetSection, kind: 'image', text: '', image: file, imageName: file.name,
    }))
    setBoard((b) => ({ ...b, items: [...b.items, ...items] }))
  }
  const moveItem = (id: string, direction: -1 | 1) => {
    setBoard((b) => {
      const index = b.items.findIndex((i) => i.id === id)
      if (index < 0) return b
      const same = b.items.filter((i) => i.sectionId === b.items[index].sectionId)
      const neighbour = same[same.findIndex((i) => i.id === id) + direction]
      if (!neighbour) return b
      const other = b.items.findIndex((i) => i.id === neighbour.id)
      const items = [...b.items]
      ;[items[index], items[other]] = [items[other], items[index]]
      return { ...b, items }
    })
  }
  const removeItem = (id: string) => {
    if (deleting !== id) { setDeleting(id); return }
    setBoard((b) => ({ ...b, items: b.items.filter((i) => i.id !== id) }))
    setDeleting(null)
    if (editor?.item?.id === id) setEditor(null)
  }
  const saveSection = (e: FormEvent) => {
    e.preventDefault()
    if (!sectionEdit?.name.trim()) return
    const name = sectionEdit.name.trim()
    if (board.sections.some((s) => s.id !== sectionEdit.id && s.name.toLowerCase() === name.toLowerCase())) {
      setSectionError('A section with this name already exists.')
      return
    }
    const section = { id: sectionEdit.id || boardId(), name }
    setBoard((b) => ({ ...b, sections: sectionEdit.id
      ? b.sections.map((s) => s.id === section.id ? section : s) : [...b.sections, section] }))
    setSectionEdit(null)
    setSectionError('')
  }
  const removeSection = (id: string) => {
    if (board.sections.length <= 1 || board.items.some((i) => i.sectionId === id)) return
    setBoard((b) => ({ ...b, sections: b.sections.filter((s) => s.id !== id) }))
    if (filter === id) setFilter('all')
    if (uploadSection === id) setUploadSection(board.sections.find((s) => s.id !== id)?.id ?? '')
    if (sectionEdit?.id === id) setSectionEdit(null)
  }

  if (loading) return <p className="text-muted dark:text-white/70">Loading your vision board…</p>
  if (!ready) return (
    <div className="space-y-3">
      <h1 className="font-heading text-4xl font-bold text-navy dark:text-white">My Vision Board</h1>
      <p role="alert" className="text-red-500">{error}</p>
      <button onClick={retry} className={secondary}>Try again</button>
    </div>
  )

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl bg-navy p-6 text-white sm:p-9">
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-28 h-64 w-64 rounded-full border border-gold/30" />
        <div aria-hidden="true" className="pointer-events-none absolute -right-8 -top-20 h-48 w-48 rounded-full border border-gold/20" />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold">2027 Vision</p>
            <h1 className="mt-2 font-heading text-4xl font-bold sm:text-5xl">My Vision Board</h1>
            <p className="mt-2 max-w-xl text-sm text-white/75">Gather the images, words and ideas that represent your year.</p>
          </div>
          <button onClick={() => void save()} disabled={!dirty || saving}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-gold px-4 py-2 text-sm font-semibold text-navy disabled:cursor-not-allowed disabled:opacity-60">
            <Save size={16} /> {saving ? 'Saving…' : 'Save board'}
          </button>
        </div>
        <p role="status" className="relative mt-3 text-xs text-white/70">{dirty ? 'Unsaved changes' : 'No unsaved changes'}</p>
      </section>
      {error && <p role="alert" className="rounded-lg bg-red-500/10 p-3 text-sm text-red-600 dark:text-red-400">{error}</p>}
      {editor && <ItemEditor key={editor.item?.id ?? editor.kind} item={editor.item} kind={editor.kind}
        sectionId={targetSection} sections={board.sections} onApply={applyItem} onCancel={() => setEditor(null)} />}

      <section className="space-y-4 rounded-2xl border border-navy/10 bg-white p-5 dark:border-white/10 dark:bg-white/5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-heading text-2xl font-bold text-navy dark:text-white">Board sections</h2>
          <button onClick={() => { setManage(!manage); setSectionEdit(null) }} className={secondary} aria-expanded={manage}>
            <Settings2 size={16} /> {manage ? 'Done managing' : 'Manage sections'}
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {[{ id: 'all', name: 'All sections' }, ...board.sections].map((s) => (
            <button key={s.id} onClick={() => { setFilter(s.id); setDeleting(null) }} aria-pressed={filter === s.id}
              className={'cursor-pointer rounded-full border px-3 py-1.5 text-sm ' + (filter === s.id
                ? 'border-emerald bg-emerald text-white' : 'border-navy/15 text-navy dark:border-white/20 dark:text-white/80')}>
              {s.name}
            </button>
          ))}
        </div>
        {manage && (
          <div className="space-y-3 border-t border-navy/10 pt-4 dark:border-white/10">
            <button onClick={() => { setSectionEdit({ id: '', name: '' }); setSectionError('') }} className={secondary}><Plus size={16} /> Add section</button>
            {sectionEdit && (
              <form onSubmit={saveSection} className="flex flex-wrap items-end gap-2">
                <label className="min-w-0 flex-1 text-sm text-navy dark:text-white">Section name
                  <input autoFocus required maxLength={60} value={sectionEdit.name}
                    onChange={(e) => setSectionEdit({ ...sectionEdit, name: e.target.value })} className={field} />
                </label>
                <button className={primary}>Apply</button>
                <button type="button" onClick={() => setSectionEdit(null)} className={secondary}>Cancel</button>
                {sectionError && <p role="alert" className="w-full text-sm text-red-500">{sectionError}</p>}
              </form>
            )}
            {board.sections.map((s) => (
              <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 text-sm text-navy dark:text-white">
                <span>{s.name}</span>
                <div className="flex gap-2">
                  <button onClick={() => { setSectionEdit(s); setSectionError('') }} className={secondary}><Pencil size={14} /> Edit</button>
                  <button onClick={() => removeSection(s.id)} disabled={board.sections.length <= 1 || board.items.some((i) => i.sectionId === s.id)}
                    title="Only empty sections can be removed" className={secondary}><Trash2 size={14} /> Remove</button>
                </div>
              </div>
            ))}
            <p className="text-xs text-muted dark:text-white/60">Move cards out of a section before removing it.</p>
          </div>
        )}
      </section>

      <section className="space-y-3 rounded-2xl border border-navy/10 bg-white p-5 dark:border-white/10 dark:bg-white/5">
        <h2 className="font-heading text-2xl font-bold text-navy dark:text-white">Add to your board</h2>
        {filter === 'all' && (
          <label className="block max-w-sm text-sm text-navy dark:text-white">Add cards to
            <select value={activeUploadSection} onChange={(e) => setUploadSection(e.target.value)} className={field}>
              {board.sections.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </label>
        )}
        <div className="flex flex-wrap gap-2">
          <label className={primary + ' focus-within:ring-2 focus-within:ring-gold'}>
            <ImagePlus size={16} /> Upload images
            <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => {
              addImages(e.currentTarget.files)
              e.currentTarget.value = ''
            }} />
          </label>
          <button onClick={() => openEditor('text')} className={secondary}><Type size={16} /> Add text</button>
          <button onClick={() => openEditor('quote')} className={secondary}><Quote size={16} /> Add quote</button>
        </div>
        {uploadError && <p role="alert" className="text-sm text-red-500">{uploadError}</p>}
        <p className="text-xs text-muted dark:text-white/60">Edit a card to add a caption or move it to another section. Use the arrows to arrange cards, then save the board.</p>
      </section>

      {board.sections.filter((s) => filter === 'all' ? board.items.some((i) => i.sectionId === s.id) : s.id === filter).map((section) => {
        const items = board.items.filter((i) => i.sectionId === section.id)
        return (
          <section key={section.id} className="space-y-3">
            <h2 className="font-heading text-3xl font-bold text-navy dark:text-white">{section.name}</h2>
            {!items.length && <p className="text-sm text-muted dark:text-white/60">No cards in this section yet.</p>}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {items.map((item, index) => (
                <article key={item.id} className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-navy/10 bg-white shadow-sm dark:border-white/10 dark:bg-white/5">
                  {item.kind === 'image' && item.image && <BoardImage image={item.image} alt={item.text || item.imageName || 'Vision board image'} />}
                  {item.kind === 'quote' && <Quote size={24} className="ml-5 mt-5 text-gold" />}
                  <div className="flex flex-1 flex-col p-5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted dark:text-white/60">{item.kind}</p>
                    {item.text && <p className={'mt-2 whitespace-pre-wrap break-words text-navy dark:text-white ' + (item.kind === 'quote' ? 'font-heading text-xl italic' : '')}>{item.text}</p>}
                    <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
                      <button onClick={() => moveItem(item.id, -1)} disabled={index === 0} aria-label="Move card earlier" className={secondary}><ArrowUp size={15} /></button>
                      <button onClick={() => moveItem(item.id, 1)} disabled={index === items.length - 1} aria-label="Move card later" className={secondary}><ArrowDown size={15} /></button>
                      <button onClick={() => openEditor(item.kind, item)} className={secondary}><Pencil size={15} /> Edit</button>
                      <button onClick={() => removeItem(item.id)} className={secondary}><Trash2 size={15} /> {deleting === item.id ? 'Confirm' : 'Remove'}</button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )
      })}
      {board.items.length === 0 && filter === 'all' && (
        <div className="rounded-2xl border border-dashed border-gold/60 p-8 text-center">
          <ImagePlus size={30} className="mx-auto text-gold" />
          <p className="mt-3 font-heading text-2xl text-navy dark:text-white">Your board is ready</p>
          <p className="mt-1 text-sm text-muted dark:text-white/60">Upload your first picture or add a quote to begin.</p>
        </div>
      )}
    </div>
  )
}