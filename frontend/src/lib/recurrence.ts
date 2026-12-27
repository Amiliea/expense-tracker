import type { Frequency } from '../types/recurring'
import { toISO } from './periods'

export const FREQ_LABELS: Record<Frequency, string> = {
  weekly: 'Каждую неделю',
  monthly: 'Каждый месяц',
  yearly: 'Каждый год',
}

function parse(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function nextOccurrence(anchorISO: string, currentISO: string, freq: Frequency): string {
  const anchor = parse(anchorISO)
  const current = parse(currentISO)

  if (freq === 'weekly') {
    const next = new Date(current)
    next.setDate(next.getDate() + 7)
    return toISO(next)
  }

  if (freq === 'monthly') {
    const first = new Date(current.getFullYear(), current.getMonth() + 1, 1)
    const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()
    first.setDate(Math.min(anchor.getDate(), daysInMonth))
    return toISO(first)
  }

  const year = current.getFullYear() + 1
  const month = anchor.getMonth()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  return toISO(new Date(year, month, Math.min(anchor.getDate(), daysInMonth)))
}

export function formatDate(iso: string): string {
  return parse(iso).toLocaleDateString('ru-RU')
}