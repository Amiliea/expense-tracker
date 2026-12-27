import { Link } from 'react-router'
import {
  ArrowDownRight, ArrowUpRight, CalendarDays, Landmark, Tag, Trash2,
} from 'lucide-react'
import type { Transaction } from '../types/transaction'
import type { Category } from '../types/category'
import { categoryColor, categoryIcon } from '../lib/categoryStyle'

type TransactionCardProps = {
  transaction: Transaction
  categoryName?: string
  category?: Category
  accountName?: string
  onDelete?: (transaction: Transaction) => void
  fresh?: boolean
  index?: number
}

const typeLabels: Record<Transaction['type'], string> = {
  income: 'Доход',
  expense: 'Расход',
}

export function TransactionCard({
  transaction,
  categoryName,
  category,
  accountName,
  onDelete,
  fresh = false,
  index = 0,
}: TransactionCardProps) {
  const income = transaction.type === 'income'
  const color = category ? categoryColor(category) : null
  const CatIcon = categoryIcon(category)

  return (
    <article
      className={`transaction-card ${transaction.type}${fresh ? ' fresh' : ''}`}
      style={{ animationDelay: `${Math.min(index, 8) * 40}ms` }}
    >
      <div
        className="tx-icon"
        aria-hidden="true"
        style={
          color
            ? { background: `color-mix(in srgb, ${color} 18%, transparent)`, color }
            : undefined
        }
      >
        {category ? (
          <CatIcon size={22} />
        ) : income ? (
          <ArrowUpRight size={22} />
        ) : (
          <ArrowDownRight size={22} />
        )}
      </div>

      <div className="tx-body">
        <h2>
          <Link to={`/transactions/${transaction.id}`}>{transaction.title}</Link>
        </h2>
        {transaction.description && <p className="tx-desc">{transaction.description}</p>}
        <div className="tx-meta">
          <span className="chip">{typeLabels[transaction.type]}</span>
          <span className="chip"><CalendarDays size={13} />{transaction.date}</span>
          <span className="chip"><Tag size={13} />{categoryName ?? transaction.category}</span>
          {accountName && (
            <span className="chip"><Landmark size={13} />{accountName}</span>
          )}
        </div>
      </div>

      <div className="tx-side">
        <div className={`transaction-amount ${transaction.type}`}>
          {income ? '+' : '−'}
          {transaction.amount.toLocaleString('ru-RU')} ₽
        </div>
        {onDelete && (
          <button
            type="button"
            className="icon-btn tx-delete"
            onClick={() => onDelete(transaction)}
            aria-label={`Удалить «${transaction.title}»`}
            title="Удалить"
          >
            <Trash2 size={16} />
          </button>
        )}
      </div>
    </article>
  )
}