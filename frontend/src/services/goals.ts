import { supabase } from '../lib/supabase'
import type { Goal, GoalInput } from '../types/goal'

type Row = {
  id: string
  title: string
  target_amount: number | string
  saved_amount: number | string
  deadline: string | null
  color: string | null
}

const COLUMNS = 'id, title, target_amount, saved_amount, deadline, color'

const toGoal = (r: Row): Goal => ({
  id: r.id,
  title: r.title,
  target: Number(r.target_amount),
  saved: Number(r.saved_amount),
  deadline: r.deadline,
  color: r.color,
})

export async function getGoals(): Promise<Goal[]> {
  const { data, error } = await supabase
    .from('goals')
    .select(COLUMNS)
    .order('created_at', { ascending: false })
  if (error) throw new Error(`Не удалось загрузить цели: ${error.message}`)
  return (data ?? []).map(toGoal)
}

export async function createGoal(input: GoalInput): Promise<Goal> {
  const { data, error } = await supabase
    .from('goals')
    .insert({
      title: input.title,
      target_amount: input.target,
      deadline: input.deadline,
      color: input.color,
    })
    .select(COLUMNS)
    .single()
  if (error) throw new Error(`Не удалось создать цель: ${error.message}`)
  return toGoal(data)
}

export async function deleteGoal(id: string): Promise<void> {
  const { data, error } = await supabase.from('goals').delete().eq('id', id).select('id')
  if (error) throw new Error(`Не удалось удалить цель: ${error.message}`)
  if (!data || data.length === 0) throw new Error('Нет прав на удаление этой цели.')
}

export async function addToGoal(id: string, delta: number): Promise<number> {
  const { data, error } = await supabase.rpc('goal_add', { p_id: id, p_delta: delta })
  if (error) throw new Error(`Не удалось обновить цель: ${error.message}`)
  return Number(data)
}