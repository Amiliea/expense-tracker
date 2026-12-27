import { Link, useSearchParams } from 'react-router'
import { Plus, Receipt, SearchX } from 'lucide-react'
import { TransactionCard } from '../components/TransactionCard'
import { EmptyState } from '../components/EmptyState'
import { useCategories } from '../hooks/useCategories'
import { useAccounts } from '../hooks/useAccounts'
import type { Transaction } from '../types/transaction'

type TransactionsPageProps = {
  transactions: Transaction[]
  hiddenIds?: string[]
  highlightId?: string | null
  onRequestDelete?: (transaction: Transaction) => void
}

export function TransactionsPage({
  transactions,
  hiddenIds = [],
  highlightId = null,
  onRequestDelete,
}: TransactionsPageProps) {
  const [params, setParams] = useSearchParams()
  const { load, names, byId } = useCategories()
  const { load: accountsLoad } = useAccounts()
  const accounts = accountsLoad.status === 'success' ? accountsLoad.data : []
  const accountNames = new Map(accounts.map((a) => [a.id, a.name]))

  const q = params.get('q') ?? ''
  const category = params.get('category') ?? ''
  const account = params.get('account') ?? ''
  const typeParam = params.get('type')
  const filterType = typeParam === 'income' || typeParam === 'expense' ? typeParam : 'all'

  function setParam(key: string, value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }

  const alive = transactions.filter((t) => !hiddenIds.includes(t.id))
  const needle = q.trim().toLowerCase()
  const visible = alive.filter(
    (t) =>
      (filterType === 'all' || t.type === filterType) &&
      (category === '' || t.category === category) &&
      (account === '' || (account === 'none' ? !t.account : t.account === account)) &&
      (needle === '' ||
        t.title.toLowerCase().includes(needle) ||
        t.description.toLowerCase().includes(needle)),
  )

  return (
    <section>
      <div className="page-header">
        <h1>Мои операции</h1>
        <Link to="/transactions/new" className="button-link">
          <Plus size={18} /> Новая операция
        </Link>
      </div>

      <div className="filter-bar">
        <div className="field">
          <label htmlFor="filter-q">Поиск</label>
          <input id="filter-q" type="search" value={q} placeholder="Название или описание"
            onChange={(e) => setParam('q', e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="filter-category">Категория</label>
          <select id="filter-category" value={category} onChange={(e) => setParam('category', e.target.value)}>
            <option value="">Все</option>
            {load.status === 'success' &&
              load.data.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="filter-account">Счёт</label>
          <select id="filter-account" value={account} onChange={(e) => setParam('account', e.target.value)}>
            <option value="">Все</option>
            <option value="none">Без счёта</option>
            {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="filter-type">Тип</label>
          <select id="filter-type" value={filterType}
            onChange={(e) => setParam('type', e.target.value === 'all' ? '' : e.target.value)}>
            <option value="all">Все</option>
            <option value="income">Доходы</option>
            <option value="expense">Расходы</option>
          </select>
        </div>
        <button type="button" className="secondary" onClick={() => setParams({}, { replace: true })}>
          Сбросить
        </button>
      </div>

      {alive.length === 0 ? (
        <EmptyState
          icon={<Receipt size={32} />}
          title="Операций пока нет"
          hint="Запишите первую трату или доход: так появятся списки, графики и аналитика."
          action={
            <Link className="btn-primary" to="/transactions/new">
              <Plus size={18} /> Добавить операцию
            </Link>
          }
        />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={<SearchX size={32} />}
          title="Ничего не найдено"
          hint="Попробуйте изменить запрос или сбросить фильтры."
          action={
            <button type="button" className="secondary" onClick={() => setParams({}, { replace: true })}>
              Сбросить фильтры
            </button>
          }
        />
      ) : (
        <div className="transaction-list">
          {visible.map((t, i) => (
            <TransactionCard
              key={t.id}
              index={i}
              transaction={t}
              category={byId.get(t.category)}
              categoryName={names.get(t.category)}
              accountName={t.account ? accountNames.get(t.account) : undefined}
              onDelete={onRequestDelete}
              fresh={t.id === highlightId}
            />
          ))}
        </div>
      )}
    </section>
  )
}