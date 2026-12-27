import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { BarChart3, PlusCircle } from 'lucide-react'
import type { Transaction } from '../types/transaction'
import type { Category } from '../types/category'
import {categoryColor} from '../lib/categoryStyle'
import {
  PRESETS, presetRange, previousRange, type PresetId, type Range,
} from '../lib/periods'
import {
  expensesByCategory, inRange, timeSeries, topExpenses, totals,
} from '../lib/analytics'
import { money, shortDate } from '../lib/format'
import { Delta } from '../components/Delta'
import { EmptyState } from '../components/EmptyState'
import { CategoryDonut } from '../components/charts/CategoryDonut'
import { FlowBars } from '../components/charts/FlowBars'

type Props = { transactions: Transaction[]; categories: Category[] }

export default function AnalyticsPage({ transactions, categories }: Props) {
  const [preset, setPreset] = useState<PresetId>('month')
  const [custom, setCustom] = useState<Range>({ from: null, to: null })

  const range: Range = preset === 'custom' ? custom : presetRange(preset)

  const nameOf = useMemo(() => {
    const map = new Map(categories.map((c) => [c.id, c.name]))
    return (id: string) => map.get(id) ?? 'Без категории'
  }, [categories])

  const colorOf = useMemo(() => {
  const map = new Map(categories.map((c) => [c.id, categoryColor(c)]))
  return (id: string) => map.get(id) ?? '#94a3b8'
}, [categories])

  const current = useMemo(() => inRange(transactions, range), [transactions, range.from, range.to])
  const prev = useMemo(() => previousRange(range), [range.from, range.to])
  const previous = useMemo(
    () => (prev ? inRange(transactions, prev.range) : []),
    [transactions, prev],
  )

  const cur = totals(current)
  const old = totals(previous)
  const slices = expensesByCategory(current, nameOf)
  const series = timeSeries(current, range)
  const top = topExpenses(current, 5)

  return (
    <section>
      <h2>Аналитика</h2>

      <div className="chips-row" role="tablist" aria-label="Период">
        {PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            className={`chip-btn ${preset === p.id ? 'active' : ''}`}
            onClick={() => setPreset(p.id)}
          >
            {p.label}
          </button>
        ))}
      </div>

      {preset === 'custom' && (
        <div className="custom-range">
          <label className="field">
            С
            <input
              type="date"
              value={custom.from ?? ''}
              onChange={(e) => setCustom({ ...custom, from: e.target.value || null })}
            />
          </label>
          <label className="field">
            По
            <input
              type="date"
              value={custom.to ?? ''}
              onChange={(e) => setCustom({ ...custom, to: e.target.value || null })}
            />
          </label>
        </div>
      )}

      {current.length === 0 ? (
        <EmptyState
          icon={<BarChart3 size={32} />}
          title="За этот период операций нет"
          hint="Выберите другой период или добавьте первую операцию — графики появятся сами."
          action={
            <Link className="btn-primary" to="/transactions/new">
              <PlusCircle size={18} /> Добавить операцию
            </Link>
          }
        />
      ) : (
        <>
          <div className="stat-grid">
            <div className="stat">
              <span className="stat-label">Доходы</span>
              <strong className="stat-value income">{money(cur.income)}</strong>
              {prev && <Delta current={cur.income} previous={old.income} goodWhen="up" label={prev.label} />}
            </div>
            <div className="stat">
              <span className="stat-label">Расходы</span>
              <strong className="stat-value expense">{money(cur.expense)}</strong>
              {prev && <Delta current={cur.expense} previous={old.expense} goodWhen="down" label={prev.label} />}
            </div>
            <div className="stat">
              <span className="stat-label">Баланс</span>
              <strong className="stat-value">{money(cur.balance)}</strong>
              {prev && <Delta current={cur.balance} previous={old.balance} goodWhen="up" label={prev.label} />}
            </div>
            <div className="stat">
              <span className="stat-label">Операций</span>
              <strong className="stat-value">{cur.count}</strong>
              {prev && <Delta current={cur.count} previous={old.count} goodWhen="up" label={prev.label} />}
            </div>
          </div>

          <div className="charts-grid">
            <div className="chart-card">
              <h3>Расходы по категориям</h3>
              {slices.length ? (
                <CategoryDonut data={slices} colorOf={(slice) => colorOf(slice.id)} />
              ) : (
                <p className="muted">Расходов в этом периоде нет.</p>
              )}
            </div>
            <div className="chart-card">
              <h3>Доходы и расходы</h3>
              <FlowBars data={series} />
            </div>
          </div>

          <div className="chart-card">
            <h3>Топ-5 самых крупных трат</h3>
            {top.length === 0 ? (
              <p className="muted">Трат пока нет.</p>
            ) : (
              <ol className="top-list">
                {top.map((t, i) => (
                  <li key={t.id}>
                    <div className="top-rank">{i + 1}</div>
                    <div className="top-main">
                      <div className="top-title">{t.title}</div>
                      <div className="top-sub">
                        {nameOf(t.category)} · {shortDate(t.date)}
                      </div>
                    </div>
                    <div className="top-amount">{money(t.amount)}</div>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </>
      )}
    </section>
  )
}