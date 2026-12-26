import { useState } from 'react'
import type { FormEvent } from 'react'
import { useCategories } from '../hooks/useCategories'
import { createCategory, renameCategory, deleteCategory } from '../services/categories'
import type { Category } from '../types/category'

function validateName(raw: string, all: Category[], excludeId?: string): string | null {
  const name = raw.trim()
  if (name.length < 2 || name.length > 50) return 'Название должно содержать от 2 до 50 символов.'
  const dup = all.some(
    (c) => c.id !== excludeId && c.name.trim().toLowerCase() === name.toLowerCase(),
  )
  return dup ? 'Категория с таким названием уже есть.' : null
}

export function CategoriesPage() {
  const { load, retry } = useCategories()
  const all = load.status === 'success' ? load.data : []

  const [newName, setNewName] = useState('')
  const [adding, setAdding] = useState(false)
  const [addError, setAddError] = useState('')

  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)
  const [rowError, setRowError] = useState<{ id: string; message: string } | null>(null)

  async function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const problem = validateName(newName, all)
    if (problem) {
      setAddError(problem)
      return
    }
    setAddError('')
    setAdding(true)
    try {
      await createCategory(newName.trim())
      setNewName('')
      retry()
    } catch (e) {
      setAddError(e instanceof Error ? e.message : 'Не удалось создать категорию.')
    } finally {
      setAdding(false)
    }
  }

  async function handleRename(id: string) {
    const problem = validateName(editName, all, id)
    if (problem) {
      setRowError({ id, message: problem })
      return
    }
    setBusyId(id)
    setRowError(null)
    try {
      await renameCategory(id, editName.trim())
      setEditingId(null)
      retry()
    } catch (e) {
      setRowError({ id, message: e instanceof Error ? e.message : 'Не удалось переименовать.' })
    } finally {
      setBusyId(null)
    }
  }

  async function handleDelete(c: Category) {
    if (!window.confirm(`Удалить категорию «${c.name}»?`)) return
    setBusyId(c.id)
    setRowError(null)
    try {
      await deleteCategory(c.id)
      retry()
    } catch (e) {
      setRowError({ id: c.id, message: e instanceof Error ? e.message : 'Не удалось удалить.' })
    } finally {
      setBusyId(null)
    }
  }

  return (
    <section>
      <h1>Категории</h1>

      <form onSubmit={handleAdd} noValidate className="inline-form">
        <label htmlFor="cat-new">Новая категория</label>
        <input
          id="cat-new"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          disabled={adding}
        />
        <button type="submit" disabled={adding}>
          {adding ? 'Добавляем...' : 'Добавить'}
        </button>
        {addError && <p role="alert">{addError}</p>}
      </form>

      {load.status === 'loading' && <p role="status">Загружаем категории...</p>}
      {load.status === 'error' && (
        <div>
          <p role="alert">{load.message}</p>
          <button type="button" onClick={retry}>Повторить</button>
        </div>
      )}

      {load.status === 'success' && (
        <ul>
          {all.map((c) => (
            <li key={c.id}>
              {editingId === c.id ? (
                <>
                  <input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    disabled={busyId === c.id}
                  />
                  <button type="button" onClick={() => handleRename(c.id)} disabled={busyId === c.id}>
                    {busyId === c.id ? 'Сохраняем...' : 'Сохранить'}
                  </button>
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => {
                      setEditingId(null)
                      setRowError(null)
                    }}
                    disabled={busyId === c.id}
                  >
                    Отмена
                  </button>
                </>
              ) : (
                <>
                  <span>{c.name}</span>
                  {c.editable ? (
                    <>
                      <button
                        type="button"
                        className="secondary"
                        disabled={busyId !== null}
                        onClick={() => {
                          setEditingId(c.id)
                          setEditName(c.name)
                          setRowError(null)
                        }}
                      >
                        Переименовать
                      </button>
                      <button
                        type="button"
                        className="danger"
                        disabled={busyId !== null}
                        onClick={() => handleDelete(c)}
                      >
                        {busyId === c.id ? 'Удаляем...' : 'Удалить'}
                      </button>
                    </>
                  ) : (
                    <small> (общая, только чтение)</small>
                  )}
                </>
              )}
              {rowError?.id === c.id && <p role="alert">{rowError.message}</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}