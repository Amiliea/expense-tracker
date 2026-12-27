export type AccountKind = 'cash' | 'card' | 'savings' | 'other'

export type Account = {
  id: string
  name: string
  kind: AccountKind
  initial: number
  color: string | null
}

export type AccountInput = {
  name: string
  kind: AccountKind
  initial: number
  color: string
}