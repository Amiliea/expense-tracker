import { useState } from 'react'
import type { FormEvent } from 'react'
import { ChevronDown } from 'lucide-react'
import { useCategories } from '../hooks/useCategories'
import { createCategory, updateCategory, deleteCategory } from '../services/categories'
import type { Category } from '../types/category'
import { CategoryPicker } from '../components/CategoryPicker'
import {
  CATEGORY_COLORS,
  CategoryBadge,
  DEFAULT_ICON,
  categoryColor,
  categoryIconKey,
} from '../lib/categoryStyle'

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
  const [newColor, setNewColor] = useState(CATEGORY_COLORS[0])
  const [newIcon, setNewIcon] = useState(DEFAULT_ICON)
  const [adding, setAdding] = useState(false)
  const [addError, setAddError] = useState('')

  const [openId, setOpenId] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [editColor, setEditColor] = useState(CATEGORY_COLORS[0])
  const [editIcon, setEditIcon] = useState(DEFAULT_ICON)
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
      await createCategory(newName.trim(), { color: newColor, icon: newIcon })
      setNewName('')
      setNewIcon(DEFAULT_ICON)
      retry()
    } catch (e) {
      setAddError(e instanceof Error ? e.message : 'Не удалось создать категорию.')
    } finally {
      setAdding(false)
    }
  }

  async function handleSave(id: string) {
    const problem = validateName(editName, all, id)
    if (problem) {
      setRowError({ id, message: problem })
      return
    }
    setBusyId(id)
    setRowError(null)
    try {
      await updateCategory(id, { name: editName.trim(), color: editColor, icon: editIcon })
      setEditingId(null)
      setOpenId(null)
      retry()
    } catch (e) {
      setRowError({ id, message: e instanceof Error ? e.message : 'Не удалось сохранить.' })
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

  function toggle(c: Category) {
    if (!c.editable) return
    setOpenId((current) => (current === c.id ? null : c.id))
  }

  return (
    <section>
      <h1>Категории</h1>

      <form onSubmit={handleAdd} noValidate className="cat-form">
        <label htmlFor="cat-new">Новая категория</label>
        <div className="cat-form-row">
          <CategoryBadge
            category={{ id: 'new', name: newName, color: newColor, icon: newIcon }}
            size={44}
          />
          <input
            id="cat-new"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            disabled={adding}
            placeholder="Например, Кофе"
          />
        </div>
        <CategoryPicker
          color={newColor}
          icon={newIcon}
          onColor={setNewColor}
          onIcon={setNewIcon}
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
        <ul className="cat-list">
          {all.map((c) => (
            <li
              key={c.id}
              className={`cat-row${c.editable ? ' tappable' : ''}${openId === c.id ? ' open' : ''}`}
            >
              {editingId === c.id ? (
                <div className="cat-edit">
                  <div className="cat-form-row">
                    <CategoryBadge
                      category={{ ...c, color: editColor, icon: editIcon }}
                      size={44}
                    />
                    <input
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      disabled={busyId === c.id}
                    />
                  </div>
                  <CategoryPicker
                    color={editColor}
                    icon={editIcon}
                    onColor={setEditColor}
                    onIcon={setEditIcon}
                    disabled={busyId === c.id}
                  />
                  <div className="cat-actions">
                    <button type="button" onClick={() => handleSave(c.id)} disabled={busyId === c.id}>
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
                  </div>
                </div>
              ) : (
                <>
                  <div
                    className="cat-main"
                    role={c.editable ? 'button' : undefined}
                    tabIndex={c.editable ? 0 : undefined}
                    aria-expanded={c.editable ? openId === c.id : undefined}
                    onClick={() => toggle(c)}
                    onKeyDown={(e) => {
                      if (c.editable && (e.key === 'Enter' || e.key === ' ')) {
                        e.preventDefault()
                        toggle(c)
                      }
                    }}
                  >
                    <CategoryBadge category={c} />
                    <div className="cat-name">
                      {c.name}
                      {!c.editable && <small>общая, только чтение</small>}
                    </div>
                    {c.editable && <ChevronDown size={18} className="cat-chevron" />}
                  </div>

                  {c.editable && (
                    <div className="cat-actions">
                      <button
                        type="button"
                        className="secondary"
                        disabled={busyId !== null}
                        onClick={() => {
                          setEditingId(c.id)
                          setEditName(c.name)
                          setEditColor(categoryColor(c))
                          setEditIcon(categoryIconKey(c))
                          setRowError(null)
                        }}
                      >
                        Изменить
                      </button>
                      <button
                        type="button"
                        className="danger"
                        disabled={busyId !== null}
                        onClick={() => handleDelete(c)}
                      >
                        {busyId === c.id ? 'Удаляем...' : 'Удалить'}
                      </button>
                    </div>
                  )}
                </>
              )}
              {rowError?.id === c.id && <p role="alert" className="cat-error">{rowError.message}</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}