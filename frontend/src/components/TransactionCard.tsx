import { Link } from 'react-router'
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
  return (
    <article className="transaction-card">
      <h2>
        <Link to={`/transactions/${transaction.id}`}>{transaction.title}</Link>
      </h2>
      <p>{transaction.description}</p>
      <p>
        <span className={`transaction-type ${transaction.type}`}>
          {typeLabels[transaction.type]}
        </span>
        {' · '}
        <span className={`transaction-amount ${transaction.type}`}>
          {transaction.amount} ₽
        </span>
      </p>
      <p>Дата: {transaction.date}</p>
      <p>Категория: {categoryName ?? transaction.category}</p>
    </article>
  )
}