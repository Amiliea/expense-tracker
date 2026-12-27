import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { TransactionForm } from '../components/TransactionForm'
import { TemplateChips } from '../components/TemplateChips'
import { computeTemplates } from '../lib/templates'
import type { Template } from '../lib/templates'
import type { Transaction, TransactionDraft, TransactionInput } from '../types/transaction'

type NewTransactionPageProps = {
  onCreate: (input: TransactionInput) => Promise<string>
  transactions: Transaction[]
}

const LAST_ACCOUNT_KEY = 'lastAccount'

function readLastAccount(): string {
  try {
    return localStorage.getItem(LAST_ACCOUNT_KEY) ?? ''
  } catch {
    return ''
  }
}

function saveLastAccount(id: string | null) {
  try {
    localStorage.setItem(LAST_ACCOUNT_KEY, id ?? '')
  } catch {

  }
}

export function NewTransactionPage({ onCreate, transactions }: NewTransactionPageProps) {
  const navigate = useNavigate()
  const [template, setTemplate] = useState<Template | null>(null)
  const [formKey, setFormKey] = useState(0)

  const templates = useMemo(() => computeTemplates(transactions), [transactions])

  const initialValues: TransactionDraft = {
    title: template?.title ?? '',
    description: template?.description ?? '',
    type: template?.type ?? 'expense',
    amount: template ? String(template.amount) : '',
    date: new Date().toISOString().split('T')[0],
    category: template?.category ?? '',
    account: template?.account ?? readLastAccount(),
  }

  return (
    <section>
      <h1>Создание операции</h1>

      <TemplateChips
        templates={templates}
        onPick={(t) => {
          setTemplate(t)
          setFormKey((k) => k + 1) 
        }}
      />

      <TransactionForm
        key={formKey}
        initialValues={initialValues}
        onSave={async (input) => {
          const newId = await onCreate(input)
          saveLastAccount(input.account)
          navigate(`/transactions/${newId}`)
        }}
        onCancel={() => navigate('/transactions')}
      />
    </section>
  )
}