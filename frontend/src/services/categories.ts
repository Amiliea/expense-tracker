import { supabase } from '../lib/supabase'
import type { Category } from '../types/category'

function isCategory(value: unknown): value is Category {
  if (typeof value !== 'object' || value === null) return false
  return (
    'id' in value &&
    typeof value.id === 'string' &&
    value.id.trim().length > 0 &&
    value.id === value.id.trim() &&
    'name' in value &&
    typeof value.name === 'string' &&
    value.name.trim().length > 0
  )
}

export function parseCategories(value: unknown): Category[] {
  if (!Array.isArray(value) || !value.every(isCategory)) {
    throw new Error('Неверная структура справочника категорий.')
  }
  const categories: Category[] = value
  const ids = new Set(categories.map((c) => c.id))
  if (ids.size !== categories.length) {
    throw new Error('В справочнике повторяются идентификаторы.')
  }
  return categories
}

export async function getCategories(signal: AbortSignal): Promise<Category[]> {
  const { data, error } = await supabase
    .from('categories')
    .select('id, name, owner_id')
    .order('name')
    .abortSignal(signal)

  if (signal.aborted) throw new DOMException('Запрос отменён', 'AbortError')
  if (error) throw new Error(`Не удалось загрузить категории: ${error.message}`)

  return parseCategories(
    (data ?? []).map((r) => ({ id: r.id, name: r.name, editable: r.owner_id !== null })),
  )
}

export async function createCategory(name: string): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Пользователь не авторизован')

  const { error } = await supabase
    .from('categories')
    .insert({ id: crypto.randomUUID(), name, owner_id: user.id })
  if (error) {
    if (error.code === '23505') throw new Error('Категория с таким названием уже есть.')
    throw new Error(`Не удалось создать категорию: ${error.message}`)
  }
}

export async function renameCategory(id: string, name: string): Promise<void> {
  const { data, error } = await supabase
    .from('categories').update({ name }).eq('id', id).select('id')
  if (error) {
    if (error.code === '23505') throw new Error('Категория с таким названием уже есть.')
    throw new Error(`Не удалось переименовать категорию: ${error.message}`)
  }
  if (!data || data.length === 0) throw new Error('Нет прав на изменение этой категории.')
}

export async function deleteCategory(id: string): Promise<void> {
  const { count, error: countError } = await supabase
    .from('transactions')
    .select('id', { count: 'exact', head: true })
    .eq('category_id', id)
  if (countError) throw new Error(`Не удалось проверить связи: ${countError.message}`)
  if (count && count > 0) {
    throw new Error(`Категория используется в операциях (${count}). Сначала измените или удалите их.`)
  }

  const { data, error } = await supabase
    .from('categories').delete().eq('id', id).select('id')
  if (error) {
    if (error.code === '23503') throw new Error('Категория связана с операциями, удалить нельзя.')
    throw new Error(`Не удалось удалить категорию: ${error.message}`)
  }
  if (!data || data.length === 0) throw new Error('Нет прав на удаление этой категории.')
}