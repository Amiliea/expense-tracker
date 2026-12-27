import { useState } from 'react'
import type { FormEvent } from 'react'
import { RefreshCw, Save } from 'lucide-react'
import type { TransactionDraft, TransactionInput } from '../types/transaction'
import { useCategories } from '../hooks/useCategories'
import { useAccounts } from '../hooks/useAccounts'

type TransactionFormProps = {
  initialValues: TransactionDraft
  onSave: (input: TransactionInput) => Promise<void>
  onCancel: () => void
}

export function TransactionForm(props: TransactionFormProps) {
  const [draft, setDraft] = useState<TransactionDraft>(() => ({ ...props.initialValues }))
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const { load, retry } = useCategories()
  const { load: accountsLoad } = useAccounts()
  const categories = load.status === 'success' ? load.data : []
  const accounts = accountsLoad.status === 'success' ? accountsLoad.data : []
  const selectedCategoryExists = categories.some((c) => c.id === draft.category)
  const accountExists = accounts.some((a) => a.id === draft.account)
  const canSave =
    load.status === 'success' && selectedCategoryExists && accountsLoad.status !== 'loading'

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return

    if (!canSave) {
      setError('Дождитесь справочников и выберите доступную категорию.')
      return
    }

    const title = draft.title.trim()
    if (title.length < 3 || title.length > 100) {
      setError('Название должно содержать от 3 до 100 символов.')
      return
    }

    const amountStr = draft.amount.trim()
    if (amountStr === '') {
      setError('Укажите сумму.')
      return
    }

    const amount = Number(amountStr)
    if (!Number.isFinite(amount) || amount <= 0) {
      setError('Сумма должна быть числом больше нуля.')
      return
    }

    if (!draft.date) {
      setError('Укажите дату операции.')
      return
    }

    const account =
      accountsLoad.status === 'success'
        ? accountExists ? draft.account : null
        : draft.account || null

    setError('')
    setSaving(true)
    try {
      await props.onSave({
        title,
        description: draft.description,
        type: draft.type,
        amount,
        date: draft.date,
        category: draft.category,
        account,
      })
    } catch (e) {
      setError(
        e instanceof Error
          ? `${e.message} Введённые данные сохранены в форме, попробуйте ещё раз.`
          : 'Не удалось сохранить. Введённые данные сохранены в форме, попробуйте ещё раз.',
      )
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="tx-form">
      <fieldset disabled={saving} className="tx-fieldset">
        <div className="field full">
          <label htmlFor="tx-title">Название</label>
          <input
            id="tx-title"
            value={draft.title}
            required
            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
          />
        </div>

        <div className="field full">
          <label htmlFor="tx-desc">Описание</label>
          <textarea
            id="tx-desc"
            value={draft.description}
            onChange={(e) => setDraft({ ...draft, description: e.target.value })}
          />
        </div>

        <div className="field">
          <label htmlFor="tx-type">Тип операции</label>
          <select
            id="tx-type"
            value={draft.type}
            onChange={(e) => {
              const val = e.target.value
              if (val === 'income' || val === 'expense') {
                setDraft({ ...draft, type: val })
              }
            }}
          >
            <option value="expense">Расход</option>
            <option value="income">Доход</option>
          </select>
        </div>

        <div className="field">
          <label htmlFor="tx-amount">Сумма (₽)</label>
          <input
            id="tx-amount"
            type="number"
            inputMode="decimal"
            min="0.01"
            step="0.01"
            value={draft.amount}
            required
            onWheel={(e) => e.currentTarget.blur()}
            onChange={(e) => setDraft({ ...draft, amount: e.target.value })}
          />
        </div>

        <div className="field">
          <label htmlFor="tx-date">Дата</label>
          <input
            id="tx-date"
            type="date"
            value={draft.date}
            required
            onChange={(e) => setDraft({ ...draft, date: e.target.value })}
          />
        </div>

        <div className="field">
          <label htmlFor="tx-category">Категория</label>
          <select
            id="tx-category"
            value={draft.category}
            required
            disabled={load.status !== 'success' || categories.length === 0}
            onChange={(e) => setDraft({ ...draft, category: e.target.value })}
          >
            <option value="">Выберите категорию</option>
            {draft.category !== '' && !selectedCategoryExists && (
              <option value={draft.category} disabled>
                Текущий код: {draft.category} — выберите доступную категорию
              </option>
            )}
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="tx-account">Счёт</label>
          <select
            id="tx-account"
            value={accountExists ? draft.account : ''}
            disabled={accountsLoad.status === 'loading'}
            onChange={(e) => setDraft({ ...draft, account: e.target.value })}
          >
            <option value="">Без счёта</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </div>

        <div className="field full category-status">
          {load.status === 'loading' && <p role="status">Загружаем категории...</p>}
          {load.status === 'error' && (
            <div role="alert">
              <p>{load.message}</p>
              <button type="button" onClick={retry}>Повторить</button>
            </div>
          )}
          {load.status === 'success' && categories.length === 0 && (
            <p role="status">Категорий пока нет. Сохранение недоступно.</p>
          )}
          <button
            type="button"
            className="secondary small"
            onClick={retry}
            disabled={load.status === 'loading'}
          >
            <RefreshCw size={15} /> Обновить справочник
          </button>
        </div>
      </fieldset>

      {error && <p role="alert">{error}</p>}
      {saving && <p role="status">Сохраняем...</p>}

      <div className="form-actions">
        <button type="submit" disabled={!canSave || saving}>
          <Save size={18} /> {saving ? 'Сохраняем...' : 'Сохранить'}
        </button>
        <button type="button" className="secondary" onClick={props.onCancel} disabled={saving}>
          Отмена
        </button>
      </div>
    </form>
  )
}