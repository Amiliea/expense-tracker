import { supabase } from '../lib/supabase'
import { compressImage } from '../lib/image'

const BUCKET = 'receipts'
export const MAX_FILES = 10
const MAX_BYTES = 5 * 1024 * 1024
const EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'application/pdf': 'pdf',
}

export type Attachment = {
  path: string
  size: number
  mime: string
  createdAt: string
  url: string
}

async function currentUserId(): Promise<string> {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) throw new Error('Сессия истекла. Войдите заново.')
  return session.user.id
}

export async function listAttachments(transactionId: string): Promise<Attachment[]> {
  const uid = await currentUserId()
  const folder = `${uid}/${transactionId}`

  const { data, error } = await supabase.storage.from(BUCKET).list(folder, {
    limit: 50,
    sortBy: { column: 'created_at', order: 'asc' },
  })
  if (error) throw new Error(`Не удалось загрузить вложения: ${error.message}`)

  const files = (data ?? []).filter((f) => !!f.id)
  if (files.length === 0) return []

  const paths = files.map((f) => `${folder}/${f.name}`)
  const { data: signed, error: signError } = await supabase.storage
    .from(BUCKET)
    .createSignedUrls(paths, 3600)
  if (signError) throw new Error(`Не удалось получить ссылки: ${signError.message}`)

  return files.map((f, i) => ({
    path: paths[i],
    size: Number(f.metadata?.size ?? 0),
    mime: String(f.metadata?.mimetype ?? ''),
    createdAt: f.created_at ?? '',
    url: signed?.find((s) => s.path === paths[i])?.signedUrl ?? '',
  }))
}

export async function uploadAttachment(transactionId: string, file: File): Promise<void> {
  if (!(file.type in EXT)) {
    throw new Error('Можно загружать фото (JPG, PNG, WebP) и PDF.')
  }
  const blob = await compressImage(file)
  if (blob.size > MAX_BYTES) throw new Error('Файл слишком большой: максимум 5 МБ.')

  const type = blob.type || file.type
  const uid = await currentUserId()
  const name = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${EXT[type] ?? 'bin'}`

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(`${uid}/${transactionId}/${name}`, blob, { contentType: type, upsert: false })
  if (error) throw new Error(`Не удалось загрузить файл: ${error.message}`)
}

export async function deleteAttachment(path: string): Promise<void> {
  const { error } = await supabase.storage.from(BUCKET).remove([path])
  if (error) throw new Error(`Не удалось удалить файл: ${error.message}`)
}

export async function removeAllAttachments(transactionId: string): Promise<void> {
  const uid = await currentUserId()
  const folder = `${uid}/${transactionId}`
  const { data } = await supabase.storage.from(BUCKET).list(folder, { limit: 100 })
  const paths = (data ?? []).filter((f) => !!f.id).map((f) => `${folder}/${f.name}`)
  if (paths.length > 0) await supabase.storage.from(BUCKET).remove(paths)
}