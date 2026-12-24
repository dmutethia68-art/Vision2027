import { useEffect, useRef, useState } from 'react'
import { newBoard, readBoard, writeBoard, type VisionBoard } from './visionBoardData'

export function useVisionBoard() {
  const [board, setBoard] = useState<VisionBoard>(newBoard)
  const [savedBoard, setSavedBoard] = useState<VisionBoard | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const savingRef = useRef(false)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    readBoard().then((loaded) => {
      if (!active) return
      setBoard(loaded)
      setSavedBoard(loaded)
    }).catch(() => {
      if (active) setError('The board could not be loaded. Check that browser storage is available and try again.')
    }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [attempt])

  const dirty = savedBoard !== null && board !== savedBoard
  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = '' }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  const save = async () => {
    if (!savedBoard || savingRef.current) return
    savingRef.current = true
    setSaving(true)
    setError('')
    const snapshot = board
    try {
      await writeBoard(snapshot)
      setSavedBoard(snapshot)
    } catch {
      setError('The board could not be saved. Your changes are still here. Check available browser storage and try again.')
    } finally {
      savingRef.current = false
      setSaving(false)
    }
  }

  return {
    board, setBoard, loading, saving, dirty, error, save,
    ready: savedBoard !== null,
    retry: () => setAttempt((n) => n + 1),
  }
}