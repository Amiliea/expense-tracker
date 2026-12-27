import { useCallback, useEffect, useRef, useState } from 'react'

export type PendingDelete = { id: string; title: string }

export function useUndoDelete(commit: (id: string) => Promise<void>, delay = 5000) {
  const [pending, setPending] = useState<PendingDelete | null>(null)
  const [hidden, setHidden] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const timer = useRef<number | null>(null)
  const pendingRef = useRef<PendingDelete | null>(null)
  const commitRef = useRef(commit)

  useEffect(() => {
    commitRef.current = commit
  })

  const flush = useCallback(async () => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current)
      timer.current = null
    }
    const p = pendingRef.current
    if (!p) return
    pendingRef.current = null
    setPending(null)
    try {
      await commitRef.current(p.id)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось удалить операцию.')
    } finally {
      setHidden((h) => h.filter((x) => x !== p.id))
    }
  }, [])

  const request = useCallback(
    (id: string, title: string) => {
      void flush() 
      setError(null)
      pendingRef.current = { id, title }
      setPending({ id, title })
      setHidden((h) => [...h, id])
      timer.current = window.setTimeout(() => {
        void flush()
      }, delay)
    },
    [flush, delay],
  )

  const undo = useCallback(() => {
    const p = pendingRef.current
    if (!p) return
    if (timer.current !== null) {
      window.clearTimeout(timer.current)
      timer.current = null
    }
    pendingRef.current = null
    setPending(null)
    setHidden((h) => h.filter((x) => x !== p.id))
  }, [])

  const dismissError = useCallback(() => setError(null), [])

  return { pending, hidden, error, request, undo, dismissError, delay }
}