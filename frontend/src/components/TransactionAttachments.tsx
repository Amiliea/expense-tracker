import { useEffect, useRef, useState } from 'react'
import { FileText, Paperclip, Plus, Trash2 } from 'lucide-react'
import {
  MAX_FILES, deleteAttachment, listAttachments, uploadAttachment,
} from '../services/attachments'
import type { Attachment } from '../services/attachments'

function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} КБ`
  return `${(bytes / 1024 / 1024).toFixed(1)} МБ`
}

export function TransactionAttachments({ transactionId }: { transactionId: string }) {
  const [items, setItems] = useState<Attachment[]>([])
  const [status, setStatus] = useState<'loading' | 'error' | 'ready'>('loading')
  const [loadError, setLoadError] = useState('')
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let active = true
    setStatus('loading')
    listAttachments(transactionId)
      .then((data) => {
        if (!active) return
        setItems(data)
        setStatus('ready')
      })
      .catch((e: unknown) => {
        if (!active) return
        setLoadError(e instanceof Error ? e.message : 'Не удалось загрузить вложения.')
        setStatus('error')
      })
    return () => {
      active = false
    }
  }, [transactionId, reloadKey])

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return
    setError('')
    setUploading(true)
    try {
      let count = items.length
      for (const file of Array.from(files)) {
        if (count >= MAX_FILES) throw new Error(`К операции можно приложить не больше ${MAX_FILES} файлов.`)
        await uploadAttachment(transactionId, file)
        count += 1
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось загрузить файл.')
    } finally {
      setUploading(false)
      if (inputRef.current) inputRef.current.value = ''
      setReloadKey((k) => k + 1)
    }
  }

  async function handleDelete(a: Attachment) {
    if (!window.confirm('Удалить это вложение?')) return
    setError('')
    try {
      await deleteAttachment(a.path)
      setReloadKey((k) => k + 1)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось удалить файл.')
    }
  }

  return (
    <div className="attach">
      <div className="attach-head">
        <div className="attach-title">
          <Paperclip size={18} /> Чеки и вложения
        </div>
        <button
          type="button"
          className="secondary"
          onClick={() => inputRef.current?.click()}
          disabled={uploading || status !== 'ready'}
        >
          <Plus size={16} /> {uploading ? 'Загружаем...' : 'Добавить'}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="image/*,application/pdf"
          multiple
          hidden
          onChange={(e) => handleFiles(e.target.files)}
        />
      </div>

      {error && <p role="alert">{error}</p>}
      {status === 'loading' && <p role="status" className="muted">Загружаем вложения...</p>}
      {status === 'error' && (
        <div role="alert">
          <p>{loadError}</p>
          <button type="button" onClick={() => setReloadKey((k) => k + 1)}>Повторить</button>
        </div>
      )}
      {status === 'ready' && items.length === 0 && (
        <p className="muted">
          Приложите фото чека или PDF: пригодится для гарантии и возврата.
        </p>
      )}

      {items.length > 0 && (
        <ul className="attach-grid">
          {items.map((a) => (
            <li key={a.path} className="attach-item">
              <a href={a.url} target="_blank" rel="noopener noreferrer" className="attach-thumb">
                {a.mime.startsWith('image/') ? (
                  <img src={a.url} alt="Вложение" loading="lazy" />
                ) : (
                  <div className="attach-pdf">
                    <FileText size={30} />
                    <div>PDF</div>
                  </div>
                )}
              </a>
              <div className="attach-meta">
                <div>{formatSize(a.size)}</div>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="Удалить вложение"
                  title="Удалить"
                  onClick={() => handleDelete(a)}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}