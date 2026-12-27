import type { TransactionType } from './transaction'

export type Frequency = 'weekly' | 'monthly' | 'yearly'

export type RecurringRule = {
  id: string
  title: string
  description: string
  type: TransactionType
  amount: number
  category: string
  account: string | null
  frequency: Frequency
  startDate: string
  nextDate: string
  active: boolean
}

export type RuleInput = {
  title: string
  type: TransactionType
  amount: number
  category: string
  account: string | null
  frequency: Frequency
  startDate: string
}