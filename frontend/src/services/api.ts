import { supabase } from '../lib/supabase'
import type { Health, Summary } from '../types/summary'
import type { Transaction, TransactionInput } from '../types/transaction'

const API_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:3001').replace(/\/$/, '')

type RequestOptions = {
  method?: 'GET' | 'POST'
  body?: unknown
  signal?: AbortSignal
  withAuth: boolean
}

async function request<T>(path: string, options: RequestOptions): Promise<T> {
  const headers: Record<string, string> = {}

  if (options.withAuth) {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) throw new Error('Сессия истекла. Войдите заново.')
    headers.Authorization = `Bearer ${session.access_token}`
  }
  if (options.body !== undefined) headers['Content-Type'] = 'application/json'

  let response: Response
  try {
    response = await fetch(`${API_URL}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: options.signal,
    })
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') throw e
    throw new Error('Сервер недоступен. Проверьте, что backend запущен.')
  }

  if (!response.ok) {
    let message = `Сервер вернул ошибку ${response.status}.`
    try {
      const body = await response.json()
      if (typeof body?.error?.message === 'string') message = body.error.message
    } catch {
    }
    throw new Error(message)
  }

  return (await response.json()) as T
}

export function getHealth(signal: AbortSignal): Promise<Health> {
  return request<Health>('/api/health', { signal, withAuth: false })
}

export function getSummary(params: { from?: string; to?: string }, signal: AbortSignal): Promise<Summary> {
  const qs = new URLSearchParams()
  if (params.from) qs.set('from', params.from)
  if (params.to) qs.set('to', params.to)
  const query = qs.toString()
  return request<Summary>(`/api/summary${query ? `?${query}` : ''}`, { signal, withAuth: true })
}

export function createTransactionViaApi(input: TransactionInput): Promise<Transaction> {
  return request<Transaction>('/api/transactions', { method: 'POST', body: input, withAuth: true })
}