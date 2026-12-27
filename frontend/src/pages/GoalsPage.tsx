import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { PiggyBank, Plus, Trash2, Trophy } from 'lucide-react'
import { addToGoal, createGoal, deleteGoal, getGoals } from '../services/goals'
import type { Goal } from '../types/goal'
import { CATEGORY_COLORS } from '../lib/categoryStyle'
import { EmptyState } from '../components/EmptyState'
import { ListSkeleton } from '../components/Skeleton'

const rub = (n: number) => `${n.toLocaleString('ru-RU')} ₽`

function parseAmount(raw: string): number {
  return Number(raw.trim().replace(/\s/g, '').replace(',', '.'))
}

function deadlineInfo(goal: Goal): { text: string; late: boolean } | null {
  const left = goal.target - goal.saved
  if (!goal.deadline || left <= 0) return null
  const days = Math.ceil(
    (new Date(`${goal.deadline}T00:00:00`).getTime() - Date.now()) / 86_400_000,
  )
  if (days < 0) return { text: `Срок прошёл ${-days} дн. назад`, late: true }
  const months = Math.max(days / 30, 1)
  return {
    text: `${days} дн. до срока · откладывать ≈ ${rub(Math.ceil(left / months))} в месяц`,
    late: false,
  }
}

function GoalCard(props: {
  goal: Goal
  onChange: (goal: Goal) => void
  onDelete: (goal: Goal) => void
}) {
  const { goal } = props
  const [amount, setAmount] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const color = goal.color ?? CATEGORY_COLORS[0]
  const pct = Math.min(100, Math.round((goal.saved / goal.target) * 100))
  const done = goal.saved >= goal.target
  const info = deadlineInfo(goal)

  async function apply(sign: 1 | -1) {
    const value = parseAmount(amount)
    if (!Number.isFinite(value) || value <= 0 || value > 1_000_000_000) {
      setError('Введите сумму больше нуля.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const saved = await addToGoal(goal.id, sign * Math.round(value * 100) / 100)
      props.onChange({ ...goal, saved })
      setAmount('')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось обновить цель.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <li className="goal-card">
      <div className="goal-head">
        <div className="goal-title">{goal.title}</div>
        <button
          type="button"
          className="icon-btn"
          aria-label={`Удалить цель «${goal.title}»`}
          title="Удалить"
          onClick={() => props.onDelete(goal)}
          disabled={busy}
        >
          <Trash2 size={16} />
        </button>
      </div>

      <div
        className="goal-bar"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div style={{ width: `${pct}%`, background: color }} />
      </div>

      <div className="goal-numbers">
        <strong>{rub(goal.saved)}</strong>
        <span>из {rub(goal.target)} · {pct}%</span>
      </div>

      {done && (
        <div className="goal-done">
          <Trophy size={16} /> Цель достигнута!
        </div>
      )}
      {info && <div className={`goal-info${info.late ? ' late' : ''}`}>{info.text}</div>}

      <div className="goal-actions">
        <input
          type="text"
          inputMode="decimal"
          placeholder="Сумма"
          aria-label="Сумма пополнения"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          disabled={busy}
        />
        <button type="button" onClick={() => apply(1)} disabled={busy}>
          Пополнить
        </button>
        <button type="button" className="secondary" onClick={() => apply(-1)} disabled={busy}>
          Снять
        </button>
      </div>
      {error && <p role="alert" className="goal-error">{error}</p>}
    </li>
  )
}

export function GoalsPage() {
  const [goals, setGoals] = useState<Goal[]>([])
  const [status, setStatus] = useState<'loading' | 'error' | 'ready'>('loading')
  const [loadError, setLoadError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  const [title, setTitle] = useState('')
  const [target, setTarget] = useState('')
  const [deadline, setDeadline] = useState('')
  const [color, setColor] = useState(CATEGORY_COLORS[0])
  const [adding, setAdding] = useState(false)
  const [formError, setFormError] = useState('')

  useEffect(() => {
    let active = true
    setStatus('loading')
    getGoals()
      .then((data) => {
        if (!active) return
        setGoals(data)
        setStatus('ready')
      })
      .catch((e: unknown) => {
        if (!active) return
        setLoadError(e instanceof Error ? e.message : 'Не удалось загрузить цели.')
        setStatus('error')
      })
    return () => {
      active = false
    }
  }, [reloadKey])

  async function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = title.trim()
    const sum = parseAmount(target)
    if (name.length < 2 || name.length > 60) {
      setFormError('Название должно содержать от 2 до 60 символов.')
      return
    }
    if (!Number.isFinite(sum) || sum <= 0 || sum > 1_000_000_000) {
      setFormError('Укажите сумму цели больше нуля.')
      return
    }
    setFormError('')
    setAdding(true)
    try {
      const created = await createGoal({
        title: name,
        target: Math.round(sum * 100) / 100,
        deadline: deadline || null,
        color,
      })
      setGoals((prev) => [created, ...prev])
      setTitle('')
      setTarget('')
      setDeadline('')
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Не удалось создать цель.')
    } finally {
      setAdding(false)
    }
  }

  async function handleDelete(goal: Goal) {
    if (!window.confirm(`Удалить цель «${goal.title}»?`)) return
    try {
      await deleteGoal(goal.id)
      setGoals((prev) => prev.filter((g) => g.id !== goal.id))
    } catch (e) {
      window.alert(e instanceof Error ? e.message : 'Не удалось удалить цель.')
    }
  }

  return (
    <section>
      <h1>Цели накоплений</h1>

      <form onSubmit={handleAdd} noValidate className="goal-form">
        <div className="field">
          <label htmlFor="goal-title">Название цели</label>
          <input
            id="goal-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Например, Ноутбук"
            disabled={adding}
          />
        </div>
        <div className="goal-form-row">
          <div className="field">
            <label htmlFor="goal-target">Сумма, ₽</label>
            <input
              id="goal-target"
              type="text"
              inputMode="decimal"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              placeholder="50000"
              disabled={adding}
            />
          </div>
          <div className="field">
            <label htmlFor="goal-deadline">Срок (необязательно)</label>
            <input
              id="goal-deadline"
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              disabled={adding}
            />
          </div>
        </div>
        <div className="swatches" role="group" aria-label="Цвет цели">
          {CATEGORY_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              className="swatch"
              style={{ background: c }}
              aria-label={`Цвет ${c}`}
              aria-pressed={color === c}
              onClick={() => setColor(c)}
              disabled={adding}
            />
          ))}
        </div>
        <button type="submit" disabled={adding}>
          <Plus size={18} /> {adding ? 'Создаём...' : 'Создать цель'}
        </button>
        {formError && <p role="alert">{formError}</p>}
      </form>

      {status === 'loading' && <ListSkeleton rows={3} />}

      {status === 'error' && (
        <div role="alert">
          <p>{loadError}</p>
          <button type="button" onClick={() => setReloadKey((k) => k + 1)}>
            Повторить
          </button>
        </div>
      )}

      {status === 'ready' && goals.length === 0 && (
        <EmptyState
          icon={<PiggyBank size={32} />}
          title="Целей пока нет"
          hint="Задайте цель, например «Ноутбук» или «Отпуск», и пополняйте её по мере накоплений."
        />
      )}

      {status === 'ready' && goals.length > 0 && (
        <ul className="goal-list">
          {goals.map((g) => (
            <GoalCard
              key={g.id}
              goal={g}
              onChange={(next) => setGoals((prev) => prev.map((x) => (x.id === next.id ? next : x)))}
              onDelete={handleDelete}
            />
          ))}
        </ul>
      )}
    </section>
  )
}