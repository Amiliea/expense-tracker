import { useEffect, useState } from 'react'
import type { Account } from '../types/account'
import { getAccounts } from '../services/accounts'

type AccountsLoad =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; data: Account[] }

export function useAccounts() {
  const [load, setLoad] = useState<AccountsLoad>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    setLoad({ status: 'loading' })

    getAccounts(controller.signal)
      .then((data) => {
        if (active) setLoad({ status: 'success', data })
      })
      .catch((error: unknown) => {
        if (!active) return
        setLoad({
          status: 'error',
          message: error instanceof Error ? error.message : 'Не удалось загрузить счета.',
        })
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [attempt])

  function retry() {
    setAttempt((current) => current + 1)
  }

  return { load, retry }
}