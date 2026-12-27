import { useNavigate } from 'react-router'
import { TransactionForm } from '../components/TransactionForm'
import type { TransactionDraft, TransactionInput } from '../types/transaction'

type NewTransactionPageProps = {
  onCreate: (input: TransactionInput) => Promise<string>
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

export function NewTransactionPage({ onCreate }: NewTransactionPageProps) {
  const navigate = useNavigate()

  const initialValues: TransactionDraft = {
    title: '',
    description: '',
    type: 'expense',
    amount: '',
    date: new Date().toISOString().split('T')[0],
    category: '',
    account: readLastAccount(),
  }

  return (
    <section>
      <h1>Создание операции</h1>
      <TransactionForm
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