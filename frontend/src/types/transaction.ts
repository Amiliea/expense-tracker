export type TransactionType = 'income' | 'expense'

export type Transaction = {
  id: string
  title: string
  description: string
  type: TransactionType
  amount: number
  date: string
  category: string
  account: string | null
}

export type TransactionDraft = Omit<Transaction, 'id' | 'amount' | 'account'> & {
  amount: string
  account: string
}

export type TransactionInput = Omit<Transaction, 'id'>