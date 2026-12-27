import { useEffect, useMemo, useState } from 'react'
import type { Category } from '../types/category'
import { getCategories } from '../services/categories'

type CategoriesLoad =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; data: Category[] }

export function useCategories() {
  const [load, setLoad] = useState<CategoriesLoad>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    setLoad({ status: 'loading' })

    getCategories(controller.signal)
      .then((data) => {
        if (active) setLoad({ status: 'success', data })
      })
      .catch((error: unknown) => {
        if (!active) return
        const message =
          error instanceof Error ? error.message : 'Не удалось загрузить справочник.'
        setLoad({ status: 'error', message })
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [attempt])

  function retry() {
    setLoad({ status: 'loading' })
    setAttempt((current) => current + 1)
  }

  const names = useMemo(
    () =>
      new Map<string, string>(
        load.status === 'success' ? load.data.map((c) => [c.id, c.name] as [string, string]) : [],
      ),
    [load],
  )

  const byId = useMemo(
  () => new Map<string, Category>(load.status === 'success' ? load.data.map((c) => [c.id, c]) : []),
  [load],
)

 return { load, retry, names, byId }
}