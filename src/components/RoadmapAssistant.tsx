import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Bot, CheckCircle2, LoaderCircle, Send, Sparkles, X } from 'lucide-react'
import type { Goal } from './goals'
import { askLocalCoach, checkLocalCoach, coachInstructions, LOCAL_MODEL, type CoachMessage } from './coachClient'
import './localCoach.css'

type Connection = 'checking' | 'ready' | 'model-needed' | 'offline'
type Props = { goals: Goal[] }

export default function LocalCoach({ goals }: Props) {
  const [open, setOpen] = useState(false)
  const [connection, setConnection] = useState<Connection>('checking')
  const [messages, setMessages] = useState<CoachMessage[]>([])
  const [draft, setDraft] = useState('')
  const [shareGoals, setShareGoals] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const request = useRef<AbortController | null>(null)
  const probe = useRef<AbortController | null>(null)
  const launcher = useRef<HTMLButtonElement>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  const end = useRef<HTMLDivElement>(null)

  const check = useCallback(async () => {
    probe.current?.abort()
    const controller = new AbortController()
    probe.current = controller
    setConnection('checking')
    const timeout = window.setTimeout(() => controller.abort(), 6000)
    try {
      const result = await checkLocalCoach(controller.signal)
      if (probe.current === controller) setConnection(result)
    } catch {
      if (probe.current === controller) setConnection('offline')
    } finally {
      window.clearTimeout(timeout)
    }
  }, [])

  useEffect(() => {
    if (open) input.current?.focus()
  }, [open])

  useEffect(() => () => {
    probe.current?.abort()
    probe.current = null
  }, [])

  useEffect(() => {
    if (!open) return
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [open])

  useEffect(() => {
    if (open) end.current?.scrollIntoView({ block: 'nearest' })
  }, [messages, busy, open])

  useEffect(() => () => request.current?.abort(), [])

  function openCoach() {
    setOpen(true)
    void check()
  }

  function close() {
    setOpen(false)
    launcher.current?.focus()
  }

  async function send(text: string) {
    const content = text.trim()
    if (!content || busy || connection !== 'ready') return
    const next: CoachMessage[] = [...messages, { role: 'user', content }]
    setMessages(next)
    setDraft('')
    setError('')
    setBusy(true)
    const controller = new AbortController()
    request.current = controller
    try {
      const reply = await askLocalCoach(next, coachInstructions(goals, shareGoals), controller.signal)
      setMessages([...next, { role: 'assistant', content: reply }])
    } catch {
      if (!controller.signal.aborted) setError('Could not get a reply. Check that Ollama is running and try again.')
    } finally {
      if (request.current === controller) {
        request.current = null
        setBusy(false)
      }
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void send(draft)
  }

  function changeSharing(value: boolean) {
    setShareGoals(value)
    setMessages([])
    setError('')
    setDraft('')
  }

  function clearChat() {
    setMessages([])
    setError('')
    setDraft('')
  }

  return (
    <>
      {open && (
        <section className="coach-panel" role="dialog" aria-label="Local AI Coach">
          <header className="coach-header">
            <span className="coach-avatar"><Sparkles size={22} /></span>
            <div><h2>AI Coach</h2><p>Local roadmap assistant</p></div>
            <button type="button" className="coach-icon-button" aria-label="Close AI Coach" onClick={close}><X size={20} /></button>
          </header>
          <div className="coach-connection" role="status">
            {connection === 'checking' ? <><LoaderCircle size={15} className="coach-spin" /> Checking local AI…</>
              : connection === 'ready' ? <><CheckCircle2 size={15} /> Connected to {LOCAL_MODEL}</>
              : connection === 'model-needed' ? 'Ollama is running. The model needs to be downloaded.'
              : 'Ollama is not connected.'}
          </div>
          {connection !== 'ready' && connection !== 'checking' && (
            <div className="coach-setup">
              <strong>Set up free local AI</strong>
              <p>1. Install <a href="https://ollama.com/download/windows" target="_blank" rel="noreferrer">Ollama for Windows</a> and open it.</p>
              <p>2. In your VS Code terminal, run</p>
              <code>ollama pull qwen3:4b</code>
              <p>3. When the download finishes, check the connection.</p>
              <button type="button" onClick={() => void check()}>Check connection</button>
              <small>The model download is about 2.5 GB. Local replies use your computer’s resources.</small>
            </div>
          )}
          <div className="coach-chat" aria-live="polite" aria-relevant="additions">
            {messages.length === 0 && (
              <div className="coach-welcome">
                <p>Ask me to help plan your goals or break a task into steps.</p>
                <div className="coach-prompts">
                  {['Plan my next month', 'Break a goal into steps', 'Help me build a habit'].map((prompt) => (
                    <button key={prompt} type="button" disabled={connection !== 'ready' || busy} onClick={() => void send(prompt)}>{prompt}</button>
                  ))}
                </div>
              </div>
            )}
            {messages.map((message, index) => (
              <div key={index} className={'coach-message coach-' + message.role}>
                <span>{message.role === 'user' ? 'You' : 'AI Coach'}</span>
                <p>{message.content}</p>
              </div>
            ))}
                        {busy && <p className="coach-thinking">Thinking on your computer… <button type="button" className="coach-clear" onClick={() => { request.current?.abort(); setError('Reply stopped.') }}>Stop</button></p>}
            {error && <p className="coach-error" role="alert">{error}</p>}
            <div ref={end} />
          </div>
          <div className="coach-controls">
            <label className="coach-share">
              <input type="checkbox" checked={shareGoals} disabled={busy} onChange={(event) => changeSharing(event.target.checked)} />
              Include my saved goals
            </label>
            <small>Changing this starts a new chat. Finances and journal entries are excluded.</small>
            <form onSubmit={submit} className="coach-form">
              <textarea ref={input} aria-label="Message AI Coach" placeholder="Ask your coach…" value={draft} maxLength={3000}
                onChange={(event) => setDraft(event.target.value)} disabled={busy || connection !== 'ready'} rows={2} />
              <button type="submit" aria-label="Send message" disabled={!draft.trim() || busy || connection !== 'ready'}><Send size={18} /></button>
            </form>
            {messages.length > 0 && <button type="button" className="coach-clear" disabled={busy} onClick={clearChat}>Start a new chat</button>}
          </div>
        </section>
      )}
      <button ref={launcher} type="button" className="coach-launcher" aria-label={open ? 'Close AI Coach' : 'Open AI Coach'}
        aria-expanded={open} onClick={() => open ? close() : openCoach()}>
        {open ? <X size={22} /> : <Bot size={23} />}
        <span>{open ? 'Close coach' : 'AI Coach'}</span>
      </button>
    </>
  )
}



