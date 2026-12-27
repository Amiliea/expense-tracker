import { Banknote, CreditCard, PiggyBank, Wallet } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { Account, AccountKind } from '../types/account'
import type { Transaction } from '../types/transaction'

export const KIND_META: Record<AccountKind, { label: string; Icon: LucideIcon; color: string }> = {
  cash: { label: 'Наличные', Icon: Banknote, color: '#10b981' },
  card: { label: 'Карта', Icon: CreditCard, color: '#3b82f6' },
  savings: { label: 'Накопительный', Icon: PiggyBank, color: '#f59e0b' },
  other: { label: 'Другое', Icon: Wallet, color: '#64748b' },
}

export function accountColor(account: Pick<Account, 'kind' | 'color'>): string {
  return account.color ?? KIND_META[account.kind].color
}

export function AccountBadge({ account, size = 40 }: { account: Account; size?: number }) {
  const color = accountColor(account)
  const { Icon } = KIND_META[account.kind]
  return (
    <div
      className="cat-badge"
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        color,
        background: `color-mix(in srgb, ${color} 18%, transparent)`,
      }}
    >
      <Icon size={Math.round(size * 0.55)} />
    </div>
  )
}

export type AccountStats = { balance: number; income: number; expense: number }

export function computeBalances(
  accounts: Account[],
  transactions: Transaction[],
): Map<string, AccountStats> {
  const cents = (n: number) => Math.round(n * 100)
  const acc = new Map(accounts.map((a) => [a.id, { b: cents(a.initial), i: 0, e: 0 }]))

  for (const t of transactions) {
    if (!t.account) continue
    const s = acc.get(t.account)
    if (!s) continue
    if (t.type === 'income') {
      s.b += cents(t.amount)
      s.i += cents(t.amount)
    } else {
      s.b -= cents(t.amount)
      s.e += cents(t.amount)
    }
  }

  return new Map(
    [...acc].map(([id, s]) => [id, { balance: s.b / 100, income: s.i / 100, expense: s.e / 100 }]),
  )
}