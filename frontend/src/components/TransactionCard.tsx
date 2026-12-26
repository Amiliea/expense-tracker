import { Link } from 'react-router'
import { ArrowDownRight, ArrowUpRight, CalendarDays, Tag } from 'lucide-react'
import type { Transaction } from '../types/transaction'

type TransactionCardProps = {
  transaction: Transaction
  categoryName?: string
}

const typeLabels: Record<Transaction['type'], string> = {
  income: 'Доход',
  expense: 'Расход',
}

export function TransactionCard({ transaction, categoryName }: TransactionCardProps) {
  const income = transaction.type === 'income'

  return (
    <article className={`transaction-card ${transaction.type}`}>
      <div className="tx-icon" aria-hidden="true">
        {income ? <ArrowUpRight size={22} /> : <ArrowDownRight size={22} />}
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
        </div>
      </div>

      <div className={`transaction-amount ${transaction.type}`}>
        {income ? '+' : '−'}
        {transaction.amount.toLocaleString('ru-RU')} ₽
      </div>
    </article>
  )
}