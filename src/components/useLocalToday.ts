import { useEffect, useState } from 'react'

export function useLocalToday() {
  const [today, setToday] = useState(() => new Date())
  useEffect(() => {
    let timer: number
    const refresh = () => {
      const now = new Date()
      setToday((previous) => previous.toDateString() === now.toDateString() ? previous : now)
      window.clearTimeout(timer)
      const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
      timer = window.setTimeout(refresh, midnight.getTime() - now.getTime() + 50)
    }
    refresh()
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])
  return today
}
