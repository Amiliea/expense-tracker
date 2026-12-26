import { useEffect, useState } from 'react'
import { useSummary } from '../hooks/useSummary'
import { getHealth } from '../services/api'
import type { Transaction } from '../types/transaction'
import { TrendingDown, TrendingUp, Wallet } from 'lucide-react'

type SummaryPageProps = { transactions: Transaction[] }
type ApiStatus = 'checking' | 'ok' | 'down'

const money = (value: number) =>
  value.toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ₽'

export function SummaryPage({ transactions }: SummaryPageProps) {
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const { load, retry } = useSummary(from, to, transactions)

  const [apiStatus, setApiStatus] = useState<ApiStatus>('checking')
  const [healthKey, setHealthKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setApiStatus('checking')
    getHealth(controller.signal)
      .then(() => setApiStatus('ok'))
      .catch(() => {
        if (!controller.signal.aborted) setApiStatus('down')
      })
    return () => controller.abort()
  }, [healthKey])

  return (
    <section>
      <h1>Сводка</h1>

      <p role="status">
        API:{' '}
        {apiStatus === 'checking' && 'проверяем...'}
        {apiStatus === 'ok' && '✅ доступен'}
        {apiStatus === 'down' && '❌ недоступен'}{' '}
        <button type="button" className="secondary" onClick={() => setHealthKey((k) => k + 1)}>
          Проверить
        </button>
      </p>

      <div className="filter-bar">
  <div className="field">
    <label htmlFor="sum-from">С даты</label>
    <input id="sum-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
  </div>
  <div className="field">
    <label htmlFor="sum-to">По дату</label>
    <input id="sum-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
  </div>
  <button type="button" className="secondary" onClick={() => { setFrom(''); setTo('') }}>
    Сбросить
  </button>
</div>

      {load.status === 'loading' && <p role="status">Считаем сводку...</p>}

      {load.status === 'error' && (
        <div role="alert">
          <p>{load.message}</p>
          <button type="button" onClick={retry}>Повторить</button>
        </div>
      )}

      {load.status === 'success' && (
        <>
        <div className="stat-grid">
  <div className="stat income">
    <span className="stat-icon"><TrendingUp size={20} /></span>
    <span className="stat-label">Доходы</span>
    <strong>{money(load.data.totals.income)}</strong>
  </div>
  <div className="stat expense">
    <span className="stat-icon"><TrendingDown size={20} /></span>
    <span className="stat-label">Расходы</span>
    <strong>{money(load.data.totals.expense)}</strong>
  </div>
  <div className="stat balance">
    <span className="stat-icon"><Wallet size={20} /></span>
    <span className="stat-label">Баланс</span>
    <strong>{money(load.data.totals.balance)}</strong>
  </div>
</div>
          <dl className="details-card">
            <div className="details-row">
              <dt>Операций</dt>
              <dd>{load.data.totals.count}</dd>
            </div>
            <div className="details-row">
              <dt>Средний расход</dt>
              <dd>{money(load.data.averageExpense)}</dd>
            </div>
            <div className="details-row">
              <dt>Самая крупная трата</dt>
              <dd>
                {load.data.largestExpense
                  ? `${load.data.largestExpense.title}: ${money(load.data.largestExpense.amount)} (${load.data.largestExpense.category}, ${load.data.largestExpense.date})`
                  : '—'}
              </dd>
            </div>
          </dl>

          <h2>По категориям</h2>
          {load.data.byCategory.length === 0 ? (
            <p>За выбранный период операций нет.</p>
          ) : (
            <table>
              <thead>
                <tr><th>Категория</th><th>Доходы</th><th>Расходы</th><th>Операций</th></tr>
              </thead>
              <tbody>
                {load.data.byCategory.map((c) => (
                  <tr key={c.categoryId}>
                    <td>{c.category}</td>
                    <td>{money(c.income)}</td>
                    <td>{money(c.expense)}</td>
                    <td>{c.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <h2>По месяцам</h2>
          {load.data.byMonth.length === 0 ? (
            <p>Нет данных.</p>
          ) : (
            <table>
              <thead>
                <tr><th>Месяц</th><th>Доходы</th><th>Расходы</th></tr>
              </thead>
              <tbody>
                {load.data.byMonth.map((m) => (
                  <tr key={m.month}>
                    <td>{m.month}</td>
                    <td>{money(m.income)}</td>
                    <td>{money(m.expense)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </section>
  )
}