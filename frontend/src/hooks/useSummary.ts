import { useEffect, useState } from 'react'
import { getSummary } from '../services/api'
import type { Summary } from '../types/summary'

type SummaryLoad =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; data: Summary }

export function useSummary(from: string, to: string, dataVersion: unknown) {
  const [load, setLoad] = useState<SummaryLoad>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    setLoad({ status: 'loading' })

    getSummary({ from: from || undefined, to: to || undefined }, controller.signal)
      .then((data) => {
        if (active) setLoad({ status: 'success', data })
      })
      .catch((error: unknown) => {
        if (!active) return
        setLoad({
          status: 'error',
          message: error instanceof Error ? error.message : 'Не удалось загрузить сводку.',
        })
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [from, to, dataVersion, attempt])

  return { load, retry: () => setAttempt((n) => n + 1) }
}