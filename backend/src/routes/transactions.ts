import { Router } from 'express'
import type { AuthContext } from '../middleware/auth'
import { asyncHandler, HttpError } from '../middleware/errors'
import { isRealDate } from '../lib/validation'

export const transactionsRouter = Router()

type NewTransaction = {
  title: string
  description: string
  type: 'income' | 'expense'
  amount: number
  date: string
  category: string
  account: string | null
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function validateBody(body: unknown): NewTransaction {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new HttpError(400, 'INVALID_BODY', 'Тело запроса должно быть JSON-объектом.')
  }
  const b = body as Record<string, unknown>
  const problems: string[] = []

  const title = typeof b.title === 'string' ? b.title.trim() : ''
  if (title.length < 3 || title.length > 100) problems.push('title: от 3 до 100 символов')

  const description = b.description === undefined ? '' : b.description
  if (typeof description !== 'string' || description.length > 1000) {
    problems.push('description: строка не длиннее 1000 символов')
  }

  if (b.type !== 'income' && b.type !== 'expense') problems.push('type: income или expense')

  const amount = b.amount
  if (
    typeof amount !== 'number' ||
    !Number.isFinite(amount) ||
    amount <= 0 ||
    amount > 1_000_000_000 ||
    Math.abs(amount * 100 - Math.round(amount * 100)) > 1e-6
  ) {
    problems.push('amount: число больше нуля, не более двух знаков после запятой')
  }

  if (!isRealDate(b.date)) problems.push('date: существующая дата в формате ГГГГ-ММ-ДД')

  const category = typeof b.category === 'string' ? b.category.trim() : ''
  if (category === '') problems.push('category: обязательное поле')

  let account: string | null = null
  if (b.account !== undefined && b.account !== null) {
    if (typeof b.account !== 'string' || !UUID.test(b.account)) {
      problems.push('account: идентификатор счёта или null')
    } else {
      account = b.account
    }
  }

  if (problems.length > 0) {
    throw new HttpError(400, 'VALIDATION_ERROR', `Некорректные данные: ${problems.join('; ')}.`)
  }

  return {
    title,
    description: description as string,
    type: b.type as 'income' | 'expense',
    amount: amount as number,
    date: b.date as string,
    category,
    account,
  }
}

transactionsRouter.post(
  '/',
  asyncHandler(async (req, res) => {
    const input = validateBody(req.body)
    const { client, userId } = res.locals.auth as AuthContext

    const { data: category, error: categoryError } = await client
      .from('categories')
      .select('id')
      .eq('id', input.category)
      .maybeSingle()
    if (categoryError) {
      throw new HttpError(502, 'DATABASE_ERROR', `Не удалось проверить категорию: ${categoryError.message}`)
    }
    if (!category) {
      throw new HttpError(400, 'UNKNOWN_CATEGORY', `Категория «${input.category}» не найдена или недоступна.`)
    }

    if (input.account) {
      const { data: account, error: accountError } = await client
        .from('accounts')
        .select('id')
        .eq('id', input.account)
        .maybeSingle()
      if (accountError) {
        throw new HttpError(502, 'DATABASE_ERROR', `Не удалось проверить счёт: ${accountError.message}`)
      }
      if (!account) {
        throw new HttpError(400, 'UNKNOWN_ACCOUNT', 'Счёт не найден или недоступен.')
      }
    }

    const { data, error } = await client
      .from('transactions')
      .insert({
        owner_id: userId,
        title: input.title,
        description: input.description,
        type: input.type,
        amount: input.amount,
        date: input.date,
        category_id: input.category,
        account_id: input.account,
      })
      .select('id, title, description, type, amount, date, category_id, account_id')
      .single()

    if (error) {
      if (error.code === '42501') throw new HttpError(403, 'FORBIDDEN', 'Нет прав на создание операции.')
      throw new HttpError(502, 'DATABASE_ERROR', `Не удалось создать операцию: ${error.message}`)
    }

    res.status(201).json({
      id: data.id,
      title: data.title,
      description: data.description,
      type: data.type,
      amount: Number(data.amount),
      date: data.date,
      category: data.category_id,
      account: data.account_id ?? null,
    })
  }),
)