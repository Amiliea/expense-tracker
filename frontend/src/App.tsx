import { useEffect, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import { AppLayout } from './app/AppLayout'
import { TransactionsPage } from './pages/TransactionsPage'
import { TransactionDetailsPage } from './pages/TransactionDetailsPage'
import { NewTransactionPage } from './pages/NewTransactionPage'
import { EditTransactionPage } from './pages/EditTransactionPage'
import { CategoriesPage } from './pages/CategoriesPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { AuthPage } from './pages/AuthPage'
import { supabase } from './lib/supabase'
import type { Transaction, TransactionInput } from './types/transaction'
import './App.css'
import AnalyticsPage from './pages/AnalyticsPage'
import {ListSkeleton} from "./components/Skeleton";
import { SummaryPage } from './pages/SummaryPage'
import {useCategories} from "./hooks/useCategories";
import {
  getTransactions,
  createTransaction,
  updateTransaction,
  deleteTransaction,
} from './services/transactions'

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
  const { load: categoriesLoad } = useCategories()
  const categories = categoriesLoad.status === 'success' ? categoriesLoad.data : []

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

  async function handleCreate(input: TransactionInput): Promise<string> {
    const id = await createTransaction(input)
    setTransactions((prev) => byDateDesc([{ id, ...input }, ...prev]))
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
    <Routes>
      <Route element={<AppLayout userEmail={claims.email} />}>
        <Route index element={<Navigate to="/transactions" replace />} />
        <Route
        path="analytics"
        element={<AnalyticsPage transactions={transactions} categories={categories} />}>
        </Route>
        <Route
          path="transactions"
          element={gate ?? <TransactionsPage transactions={transactions} />}
        />
        <Route path="transactions/new" element={<NewTransactionPage onCreate={handleCreate} />} />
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
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}