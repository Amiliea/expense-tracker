import type { NextFunction, Request, Response } from 'express'
import type { SupabaseClient } from '@supabase/supabase-js'
import { createUserClient } from '../lib/supabase'
import { HttpError } from './errors'

export type AuthContext = { userId: string; client: SupabaseClient }

export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const header = req.header('Authorization')
    if (!header || !header.startsWith('Bearer ') || header.slice(7).trim() === '') {
      throw new HttpError(401, 'UNAUTHORIZED', 'Нужен заголовок Authorization: Bearer <токен>. Войдите в приложение.')
    }
    const token = header.slice(7).trim()
    const client = createUserClient(token)

    const { data, error } = await client.auth.getUser(token)
    if (error || !data.user) {
      throw new HttpError(401, 'INVALID_TOKEN', 'Токен недействителен или истёк. Войдите заново.')
    }

    const context: AuthContext = { userId: data.user.id, client }
    res.locals.auth = context
    next()
  } catch (e) {
    next(e)
  }
}