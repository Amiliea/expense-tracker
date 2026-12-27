import { useState } from 'react'
import type { FormEvent } from 'react'
import type { AccountInput, AccountKind } from '../types/account'
import { CATEGORY_COLORS } from '../lib/categoryStyle'
import { KIND_META } from '../lib/accounts'

type Props = {
  initial?: AccountInput
  submitLabel: string
  onSubmit: (value: AccountInput) => Promise<void>
  onCancel?: () => void
}

export function AccountForm({ initial, submitLabel, onSubmit, onCancel }: Props) {
  const [name, setName] = useState(initial?.name ?? '')
  const [kind, setKind] = useState<AccountKind>(initial?.kind ?? 'cash')
  const [balance, setBalance] = useState(initial ? String(initial.initial) : '0')
  const [color, setColor] = useState(initial?.color ?? KIND_META.cash.color)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = name.trim()
    if (trimmed.length < 2 || trimmed.length > 40) {
      setError('Название должно содержать от 2 до 40 символов.')
      return
    }
    const initialValue = Number(balance.trim().replace(/\s/g, '').replace(',', '.'))
    if (!Number.isFinite(initialValue) || Math.abs(initialValue) > 1_000_000_000) {
      setError('Начальный остаток должен быть числом.')
      return
    }
    setError('')
    setBusy(true)
    try {
      await onSubmit({
        name: trimmed,
        kind,
        initial: Math.round(initialValue * 100) / 100,
        color,
      })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось сохранить счёт.')
      setBusy(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="goal-form">
      <div className="field">
        <label htmlFor="acc-name">Название счёта</label>
        <input
          id="acc-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Например, Карта Tinkoff"
          disabled={busy}
        />
      </div>

      <div className="goal-form-row">
        <div className="field">
          <label htmlFor="acc-kind">Тип</label>
          <select
            id="acc-kind"
            value={kind}
            onChange={(e) => {
              const next = e.target.value as AccountKind
              setKind(next)
              if (!initial) setColor(KIND_META[next].color)
            }}
            disabled={busy}
          >
            {(Object.keys(KIND_META) as AccountKind[]).map((k) => (
              <option key={k} value={k}>{KIND_META[k].label}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="acc-balance">Начальный остаток, ₽</label>
          <input
            id="acc-balance"
            type="text"
            inputMode="decimal"
            value={balance}
            onChange={(e) => setBalance(e.target.value)}
            disabled={busy}
          />
        </div>
      </div>

      <div className="swatches" role="group" aria-label="Цвет счёта">
        {CATEGORY_COLORS.map((c) => (
          <button
            key={c}
            type="button"
            className="swatch"
            style={{ background: c }}
            aria-label={`Цвет ${c}`}
            aria-pressed={color === c}
            onClick={() => setColor(c)}
            disabled={busy}
          />
        ))}
      </div>

      <div className="cat-actions">
        <button type="submit" disabled={busy}>{busy ? 'Сохраняем...' : submitLabel}</button>
        {onCancel && (
          <button type="button" className="secondary" onClick={onCancel} disabled={busy}>
            Отмена
          </button>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
    </form>
  )
}