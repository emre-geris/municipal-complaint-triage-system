/** Thin fetch wrapper: same-origin cookies, JSON, localized error extraction. */
import { readStoredLocale } from '../i18n/locale'

const BASE_URL = '/api/v1'

export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'
  json?: unknown
  formData?: FormData
  signal?: AbortSignal
}

/** FastAPI errors: `detail` is a string, or a validation array of {msg,...}. */
function extractDetail(body: unknown): string | null {
  if (typeof body !== 'object' || body === null || !('detail' in body)) return null
  const detail = (body as { detail: unknown }).detail
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail) && detail.length > 0) {
    const first = detail[0] as { msg?: unknown }
    if (typeof first.msg === 'string') {
      return first.msg.replace(/^Value error,\s*/, '')
    }
  }
  return null
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  // Tell the backend which language to localize `detail`/validation messages in
  const headers: Record<string, string> = { 'Accept-Language': readStoredLocale() }
  let body: BodyInit | undefined
  if (options.json !== undefined) {
    headers['Content-Type'] = 'application/json'
    body = JSON.stringify(options.json)
  } else if (options.formData !== undefined) {
    body = options.formData
  }

  const response = await fetch(BASE_URL + path, {
    method: options.method ?? 'GET',
    headers,
    body,
    signal: options.signal,
    credentials: 'same-origin',
  })

  if (response.status === 204) return undefined as T

  const payload: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    throw new ApiError(
      response.status,
      extractDetail(payload) ?? 'Beklenmeyen bir hata oluştu, lütfen tekrar deneyin.',
    )
  }
  return payload as T
}

/**
 * Turkish-safe error text: API errors already carry Turkish `detail`
 * messages; anything else (network failures throw the browser's English
 * TypeError) falls back to the given Turkish copy.
 */
export function apiErrorMessage(
  error: unknown,
  fallback = 'Beklenmeyen bir hata oluştu, lütfen tekrar deneyin.',
): string {
  return error instanceof ApiError ? error.message : fallback
}

/** Auth-guarded photo URL — the session cookie rides along same-origin. */
export const mediaUrl = (mediaId: number) => `${BASE_URL}/media/${mediaId}`

export const api = {
  get: <T>(path: string, signal?: AbortSignal) => request<T>(path, { signal }),
  post: <T>(path: string, json?: unknown, signal?: AbortSignal) =>
    request<T>(path, { method: 'POST', json, signal }),
  postForm: <T>(path: string, formData: FormData) =>
    request<T>(path, { method: 'POST', formData }),
  patch: <T>(path: string, json?: unknown) => request<T>(path, { method: 'PATCH', json }),
}
