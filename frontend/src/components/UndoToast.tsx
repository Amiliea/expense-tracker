import { Trash2, Undo2, X } from 'lucide-react'
import type { PendingDelete } from '../hooks/useUndoDelete'

type Props = {
  pending: PendingDelete | null
  error: string | null
  delay: number
  onUndo: () => void
  onDismissError: () => void
}

export function UndoToast({ pending, error, delay, onUndo, onDismissError }: Props) {
  if (error) {
    return (
      <div className="toast toast-error" role="alert">
        <span className="toast-text">{error}</span>
        <button type="button" className="toast-undo" onClick={onDismissError} aria-label="Закрыть">
          <X size={16} />
        </button>
      </div>
    )
  }
  if (!pending) return null
  return (
    <div className="toast" role="status" key={pending.id}>
      <Trash2 size={18} />
      <span className="toast-text">«{pending.title}» удалена</span>
      <button type="button" className="toast-undo" onClick={onUndo}>
        <Undo2 size={16} /> Отменить
      </button>
      <span className="toast-bar" style={{ animationDuration: `${delay}ms` }} />
    </div>
  )
}