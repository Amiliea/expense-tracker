import { useEffect, useRef, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import { Repeat, X } from 'lucide-react'
import { AppLayout } from './app/AppLayout'
import { TransactionsPage } from './pages/TransactionsPage'
import { TransactionDetailsPage } from './pages/TransactionDetailsPage'
import { NewTransactionPage } from './pages/NewTransactionPage'
import { EditTransactionPage } from './pages/EditTransactionPage'
import { CategoriesPage } from './pages/CategoriesPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { AuthPage } from './pages/AuthPage'
import AnalyticsPage from './pages/AnalyticsPage'
import { SummaryPage } from './pages/SummaryPage'
import { GoalsPage } from './pages/GoalsPage'
import { MorePage } from './pages/MorePage'
import { AccountsPage } from './pages/AccountsPage'
import { RecurringPage } from './pages/RecurringPage'
import { ListSkeleton } from './components/Skeleton'
import { UndoToast } from './components/UndoToast'
import { useCategories } from './hooks/useCategories'
import { useUndoDelete } from './hooks/useUndoDelete'
import { supabase } from './lib/supabase'
import type { Transaction, TransactionInput } from './types/transaction'
import './App.css'
import {
  getTransactions,
  createTransaction,
  updateTransaction,
  deleteTransaction,
} from './services/transactions'
import { runDueRules } from './services/recurring'

type Claims = { sub: string; email?: string }
type LoadState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready' }

const byDateDesc = (list: Transaction[]) =>
  [...list].sort((a, b) => b.date.localeCompare(a.date))

export default function App() {
  const [claims, setClaims] = useState<Claims | null>(null)
  const [loadingAuth, setLoadingAuth] = useState(true)

  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loadState, setLoadState] = useState<LoadState>({ status: 'loading' })
  const [reloadKey, setReloadKey] = useState(0)
  const [lastAddedId, setLastAddedId] = useState<string | null>(null)
  const [recurringNotice, setRecurringNotice] = useState<string | null>(null)
  const recurringRan = useRef(false)

  const { load: categoriesLoad } = useCategories()
  const categories = categoriesLoad.status === 'success' ? categoriesLoad.data : []

  const undoDelete = useUndoDelete((id) => handleDelete(id))

  const userId = claims?.sub ?? null

  useEffect(() => {
    supabase.auth.getClaims().then(({ data }) => {
      setClaims((data?.claims as Claims) ?? null)
      setLoadingAuth(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
      supabase.auth.getClaims().then(({ data }) => {
        setClaims((data?.claims as Claims) ?? null)
      })
    })
    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!userId) {
      setTransactions([])
      return
    }
    let active = true
    setLoadState({ status: 'loading' })
    getTransactions()
      .then((data) => {
        if (!active) return
        setTransactions(data)
        setLoadState({ status: 'ready' })
      })
      .catch((e: unknown) => {
        if (!active) return
        setLoadState({
          status: 'error',
          message: e instanceof Error ? e.message : 'Не удалось загрузить операции.',
        })
      })
    return () => {
      active = false
    }
  }, [userId, reloadKey])

  useEffect(() => {
    recurringRan.current = false
  }, [userId])

  useEffect(() => {
    if (!userId || loadState.status !== 'ready' || recurringRan.current) return
    recurringRan.current = true
    void runRecurring()
  }, [userId, loadState.status])

  if (loadingAuth) {
    return <p style={{ padding: 32 }}>Загрузка...</p>
  }

  if (!claims) {
    return <AuthPage />
  }

  const gate =
    loadState.status === 'loading' ? (
      <ListSkeleton />
    ) : loadState.status === 'error' ? (
      <div role="alert">
        <p>{loadState.message}</p>
        <button type="button" onClick={() => setReloadKey((k) => k + 1)}>
          Повторить
        </button>
      </div>
    ) : null

  async function runRecurring(): Promise<void> {
    try {
      const result = await runDueRules(async (input) => {
        const id = await createTransaction(input)
        setTransactions((prev) => byDateDesc([{ id, ...input }, ...prev]))
        return id
      })
      if (result.created > 0 || result.errors.length > 0) {
        const parts: string[] = []
        if (result.created > 0) parts.push(`Создано повторяющихся операций: ${result.created}`)
        if (result.errors.length > 0) parts.push(`Не удалось: ${result.errors[0]}`)
        setRecurringNotice(parts.join('. '))
      }
    } catch {
      
    }
  }

  async function handleCreate(input: TransactionInput): Promise<string> {
    const id = await createTransaction(input)
    setTransactions((prev) => byDateDesc([{ id, ...input }, ...prev]))
    setLastAddedId(id)
    window.setTimeout(() => setLastAddedId(null), 4000)
    return id
  }

  async function handleUpdate(id: string, input: TransactionInput): Promise<void> {
    await updateTransaction(id, input)
    setTransactions((prev) => byDateDesc(prev.map((t) => (t.id === id ? { id, ...input } : t))))
  }

  async function handleDelete(id: string): Promise<void> {
    await deleteTransaction(id)
    setTransactions((prev) => prev.filter((t) => t.id !== id))
  }

  return (
    <>
      <Routes>
        <Route element={<AppLayout userEmail={claims.email} />}>
          <Route index element={<Navigate to="/transactions" replace />} />
          <Route
            path="analytics"
            element={<AnalyticsPage transactions={transactions} categories={categories} />}
          />
          <Route
            path="transactions"
            element={
              gate ?? (
                <TransactionsPage
                  transactions={transactions}
                  hiddenIds={undoDelete.hidden}
                  highlightId={lastAddedId}
                  onRequestDelete={(t) => undoDelete.request(t.id, t.title)}
                />
              )
            }
          />
          <Route
            path="transactions/new"
            element={<NewTransactionPage onCreate={handleCreate} transactions={transactions} />}
          />
          <Route
            path="transactions/:id"
            element={
              gate ?? <TransactionDetailsPage transactions={transactions} onDelete={handleDelete} />
            }
          />
          <Route
            path="transactions/:id/edit"
            element={
              gate ?? <EditTransactionPage transactions={transactions} onUpdate={handleUpdate} />
            }
          />
          <Route path="summary" element={gate ?? <SummaryPage transactions={transactions} />} />
          <Route path="categories" element={<CategoriesPage />} />
          <Route path="goals" element={<GoalsPage />} />
          <Route path="accounts" element={gate ?? <AccountsPage transactions={transactions} />} />
          <Route path="recurring" element={<RecurringPage onChanged={runRecurring} />} />
          <Route path="more" element={<MorePage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>

      <UndoToast
        pending={undoDelete.pending}
        error={undoDelete.error}
        delay={undoDelete.delay}
        onUndo={undoDelete.undo}
        onDismissError={undoDelete.dismissError}
      />

      {recurringNotice && (
        <div className="toast" role="status">
          <Repeat size={18} />
          <span className="toast-text">{recurringNotice}</span>
          <button
            type="button"
            className="toast-undo"
            onClick={() => setRecurringNotice(null)}
            aria-label="Закрыть"
          >
            <X size={16} />
          </button>
        </div>
      )}
    </>
  )
}