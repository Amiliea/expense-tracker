import { useState } from 'react'
import { ChevronDown, Landmark } from 'lucide-react'
import { useAccounts } from '../hooks/useAccounts'
import { createAccount, deleteAccount, updateAccount } from '../services/accounts'
import type { Account } from '../types/account'
import type { Transaction } from '../types/transaction'
import { AccountBadge, KIND_META, accountColor, computeBalances } from '../lib/accounts'
import { rub } from '../lib/format'
import { AccountForm } from '../components/AccountForm'
import { EmptyState } from '../components/EmptyState'
import { ListSkeleton } from '../components/Skeleton'

export function AccountsPage({ transactions }: { transactions: Transaction[] }) {
  const { load, retry } = useAccounts()
  const accounts = load.status === 'success' ? load.data : []
  const stats = computeBalances(accounts, transactions)

  const total = accounts.reduce((sum, a) => sum + Math.round((stats.get(a.id)?.balance ?? 0) * 100), 0) / 100
  const withoutAccount = transactions.filter((t) => !t.account).length

  const [createKey, setCreateKey] = useState(0)
  const [openId, setOpenId] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [rowError, setRowError] = useState<{ id: string; message: string } | null>(null)

  async function handleDelete(account: Account) {
    if (!window.confirm(`Удалить счёт «${account.name}»?`)) return
    setBusyId(account.id)
    setRowError(null)
    try {
      await deleteAccount(account.id)
      retry()
    } catch (e) {
      setRowError({ id: account.id, message: e instanceof Error ? e.message : 'Не удалось удалить.' })
    } finally {
      setBusyId(null)
    }
  }

  return (
    <section>
      <h1>Счета</h1>

      {load.status === 'success' && accounts.length > 0 && (
        <div className="acc-total">
          <span>Всего на счетах</span>
          <strong className={total < 0 ? 'neg' : ''}>{rub(total)}</strong>
          {withoutAccount > 0 && (
            <small>Операций без счёта: {withoutAccount}, в сумму они не входят.</small>
          )}
        </div>
      )}

      <AccountForm
        key={createKey}
        submitLabel="Добавить счёт"
        onSubmit={async (value) => {
          await createAccount(value)
          setCreateKey((k) => k + 1)
          retry()
        }}
      />

      {load.status === 'loading' && <ListSkeleton rows={3} />}
      {load.status === 'error' && (
        <div role="alert">
          <p>{load.message}</p>
          <button type="button" onClick={retry}>Повторить</button>
        </div>
      )}

      {load.status === 'success' && accounts.length === 0 && (
        <EmptyState
          icon={<Landmark size={32} />}
          title="Счетов пока нет"
          hint="Добавьте «Наличные» и «Карту», и в форме операции можно будет выбирать, откуда ушли деньги."
        />
      )}

      {load.status === 'success' && accounts.length > 0 && (
        <ul className="cat-list">
          {accounts.map((a) => {
            const s = stats.get(a.id)
            const balance = s?.balance ?? 0
            return (
              <li key={a.id} className={`cat-row tappable${openId === a.id ? ' open' : ''}`}>
                {editingId === a.id ? (
                  <div className="cat-edit">
                    <AccountForm
                      initial={{ name: a.name, kind: a.kind, initial: a.initial, color: accountColor(a) }}
                      submitLabel="Сохранить"
                      onSubmit={async (value) => {
                        await updateAccount(a.id, value)
                        setEditingId(null)
                        setOpenId(null)
                        retry()
                      }}
                      onCancel={() => setEditingId(null)}
                    />
                  </div>
                ) : (
                  <>
                    <div
                      className="cat-main"
                      role="button"
                      tabIndex={0}
                      aria-expanded={openId === a.id}
                      onClick={() => setOpenId((cur) => (cur === a.id ? null : a.id))}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          setOpenId((cur) => (cur === a.id ? null : a.id))
                        }
                      }}
                    >
                      <AccountBadge account={a} />
                      <div className="cat-name">
                        {a.name}
                        <small>{KIND_META[a.kind].label}</small>
                      </div>
                      <div className={`acc-balance${balance < 0 ? ' neg' : ''}`}>{rub(balance)}</div>
                      <ChevronDown size={18} className="cat-chevron" />
                    </div>

                    <div className="cat-actions">
                      <button
                        type="button"
                        className="secondary"
                        disabled={busyId !== null}
                        onClick={() => {
                          setEditingId(a.id)
                          setRowError(null)
                        }}
                      >
                        Изменить
                      </button>
                      <button
                        type="button"
                        className="danger"
                        disabled={busyId !== null}
                        onClick={() => handleDelete(a)}
                      >
                        {busyId === a.id ? 'Удаляем...' : 'Удалить'}
                      </button>
                    </div>
                  </>
                )}
                {rowError?.id === a.id && <p role="alert" className="cat-error">{rowError.message}</p>}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}