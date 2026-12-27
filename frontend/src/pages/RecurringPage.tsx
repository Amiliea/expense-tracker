import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { ChevronDown, Repeat } from 'lucide-react'
import { createRule, deleteRule, getRules, setRuleActive } from '../services/recurring'
import type { Frequency, RecurringRule } from '../types/recurring'
import type { TransactionType } from '../types/transaction'
import { useCategories } from '../hooks/useCategories'
import { useAccounts } from '../hooks/useAccounts'
import { FREQ_LABELS, formatDate } from '../lib/recurrence'
import { rub } from '../lib/format'
import { EmptyState } from '../components/EmptyState'
import { ListSkeleton } from '../components/Skeleton'

type Props = { onChanged: () => Promise<void> }

export function RecurringPage({ onChanged }: Props) {
  const { load: catLoad, names } = useCategories()
  const { load: accLoad } = useAccounts()
  const categories = catLoad.status === 'success' ? catLoad.data : []
  const accounts = accLoad.status === 'success' ? accLoad.data : []

  const [rules, setRules] = useState<RecurringRule[]>([])
  const [status, setStatus] = useState<'loading' | 'error' | 'ready'>('loading')
  const [loadError, setLoadError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  const [title, setTitle] = useState('')
  const [type, setType] = useState<TransactionType>('expense')
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState('')
  const [account, setAccount] = useState('')
  const [frequency, setFrequency] = useState<Frequency>('monthly')
  const [startDate, setStartDate] = useState(() => new Date().toISOString().split('T')[0])
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  const [openId, setOpenId] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [rowError, setRowError] = useState<{ id: string; message: string } | null>(null)

  useEffect(() => {
    let active = true
    setStatus('loading')
    getRules()
      .then((data) => {
        if (!active) return
        setRules(data)
        setStatus('ready')
      })
      .catch((e: unknown) => {
        if (!active) return
        setLoadError(e instanceof Error ? e.message : 'Не удалось загрузить правила.')
        setStatus('error')
      })
    return () => {
      active = false
    }
  }, [reloadKey])

  async function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = title.trim()
    const sum = Number(amount.trim().replace(',', '.'))
    if (name.length < 3 || name.length > 100) {
      setFormError('Название должно содержать от 3 до 100 символов.')
      return
    }
    if (!Number.isFinite(sum) || sum <= 0 || sum > 1_000_000_000) {
      setFormError('Сумма должна быть числом больше нуля.')
      return
    }
    if (!category) {
      setFormError('Выберите категорию.')
      return
    }
    if (!startDate) {
      setFormError('Укажите дату первого платежа.')
      return
    }
    setFormError('')
    setSaving(true)
    try {
      await createRule({
        title: name,
        type,
        amount: Math.round(sum * 100) / 100,
        category,
        account: account || null,
        frequency,
        startDate,
      })
      setTitle('')
      setAmount('')
      await onChanged() 
      setReloadKey((k) => k + 1)
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Не удалось создать правило.')
    } finally {
      setSaving(false)
    }
  }

  async function handleToggle(rule: RecurringRule) {
    setBusyId(rule.id)
    setRowError(null)
    try {
      const updated = await setRuleActive(rule, !rule.active)
      setRules((prev) => prev.map((r) => (r.id === rule.id ? updated : r)))
    } catch (e) {
      setRowError({ id: rule.id, message: e instanceof Error ? e.message : 'Не удалось обновить.' })
    } finally {
      setBusyId(null)
    }
  }

  async function handleDelete(rule: RecurringRule) {
    if (!window.confirm(`Удалить правило «${rule.title}»? Уже созданные операции останутся.`)) return
    setBusyId(rule.id)
    setRowError(null)
    try {
      await deleteRule(rule.id)
      setRules((prev) => prev.filter((r) => r.id !== rule.id))
    } catch (e) {
      setRowError({ id: rule.id, message: e instanceof Error ? e.message : 'Не удалось удалить.' })
    } finally {
      setBusyId(null)
    }
  }

  return (
    <section>
      <h1>Повторяющиеся операции</h1>

      <form onSubmit={handleAdd} noValidate className="goal-form">
        <div className="field">
          <label htmlFor="rec-title">Название</label>
          <input
            id="rec-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Например, Аренда квартиры"
            disabled={saving}
          />
        </div>

        <div className="goal-form-row">
          <div className="field">
            <label htmlFor="rec-type">Тип</label>
            <select id="rec-type" value={type} disabled={saving}
              onChange={(e) => setType(e.target.value === 'income' ? 'income' : 'expense')}>
              <option value="expense">Расход</option>
              <option value="income">Доход</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="rec-amount">Сумма, ₽</label>
            <input
              id="rec-amount"
              type="text"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              disabled={saving}
            />
          </div>
        </div>

        <div className="goal-form-row">
          <div className="field">
            <label htmlFor="rec-category">Категория</label>
            <select id="rec-category" value={category} disabled={saving || catLoad.status !== 'success'}
              onChange={(e) => setCategory(e.target.value)}>
              <option value="">Выберите категорию</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="rec-account">Счёт</label>
            <select id="rec-account" value={account} disabled={saving}
              onChange={(e) => setAccount(e.target.value)}>
              <option value="">Без счёта</option>
              {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </div>
        </div>

        <div className="goal-form-row">
          <div className="field">
            <label htmlFor="rec-freq">Как часто</label>
            <select id="rec-freq" value={frequency} disabled={saving}
              onChange={(e) => setFrequency(e.target.value as Frequency)}>
              {(Object.keys(FREQ_LABELS) as Frequency[]).map((f) => (
                <option key={f} value={f}>{FREQ_LABELS[f]}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="rec-start">Первый платёж</label>
            <input id="rec-start" type="date" value={startDate} disabled={saving}
              onChange={(e) => setStartDate(e.target.value)} />
          </div>
        </div>

        <button type="submit" disabled={saving}>
          {saving ? 'Создаём...' : 'Добавить правило'}
        </button>
        {formError && <p role="alert">{formError}</p>}
      </form>

      {status === 'loading' && <ListSkeleton rows={3} />}
      {status === 'error' && (
        <div role="alert">
          <p>{loadError}</p>
          <button type="button" onClick={() => setReloadKey((k) => k + 1)}>Повторить</button>
        </div>
      )}

      {status === 'ready' && rules.length === 0 && (
        <EmptyState
          icon={<Repeat size={32} />}
          title="Повторяющихся операций нет"
          hint="Добавьте аренду, подписку или зарплату: операции будут создаваться сами в нужный день."
        />
      )}

      {status === 'ready' && rules.length > 0 && (
        <ul className="cat-list">
          {rules.map((r) => {
            const color = r.type === 'income' ? '#10b981' : '#f43f5e'
            return (
              <li key={r.id} className={`cat-row tappable${openId === r.id ? ' open' : ''}`}>
                <div
                  className="cat-main"
                  role="button"
                  tabIndex={0}
                  aria-expanded={openId === r.id}
                  onClick={() => setOpenId((cur) => (cur === r.id ? null : r.id))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      setOpenId((cur) => (cur === r.id ? null : r.id))
                    }
                  }}
                >
                  <div
                    className="cat-badge"
                    aria-hidden="true"
                    style={{
                      width: 40,
                      height: 40,
                      color,
                      background: `color-mix(in srgb, ${color} 18%, transparent)`,
                      opacity: r.active ? 1 : 0.5,
                    }}
                  >
                    <Repeat size={22} />
                  </div>
                  <div className="cat-name">
                    {r.title}
                    <small>
                      {FREQ_LABELS[r.frequency]} · {names.get(r.category) ?? r.category}
                      {' · '}
                      {r.active ? `следующая ${formatDate(r.nextDate)}` : 'на паузе'}
                    </small>
                  </div>
                  <div className="acc-balance" style={{ color }}>
                    {r.type === 'income' ? '+' : '−'}{rub(r.amount)}
                  </div>
                  <ChevronDown size={18} className="cat-chevron" />
                </div>

                <div className="cat-actions">
                  <button type="button" className="secondary" disabled={busyId !== null}
                    onClick={() => handleToggle(r)}>
                    {r.active ? 'Пауза' : 'Возобновить'}
                  </button>
                  <button type="button" className="danger" disabled={busyId !== null}
                    onClick={() => handleDelete(r)}>
                    {busyId === r.id ? 'Подождите...' : 'Удалить'}
                  </button>
                </div>
                {rowError?.id === r.id && <p role="alert" className="cat-error">{rowError.message}</p>}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}