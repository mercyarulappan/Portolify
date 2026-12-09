import type { PortfolioState } from '../types'
import { apiUrl } from '../api'

export type PortfolioStatus = 'DRAFT' | 'PUBLISHED' | 'UNPUBLISHED'
export type PortfolioRecord = {
  slug: string
  status: PortfolioStatus
  draft?: PortfolioState | null
  portfolio?: PortfolioState
  createdAt?: string
  updatedAt: string
  publishedAt?: string | null
}

async function responseError(response: Response) {
  try {
    const body = await response.json() as { error?: string }
    if (body.error) return body.error
  } catch {
    return `Request failed (${response.status}).`
  }
  return `Request failed (${response.status}).`
}

async function readJson<T>(response: Response): Promise<T> {
  if (!response.ok) throw new Error(await responseError(response))
  return await response.json() as T
}

async function postJson<T>(path: string, value: unknown): Promise<T> {
  const response = await fetch(apiUrl(path), {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(value),
  })
  return readJson<T>(response)
}

export async function getPortfolioRecord() {
  const response = await fetch(apiUrl('/api/portfolio'), { credentials: 'include', cache: 'no-store' })
  return readJson<PortfolioRecord | null>(response)
}

export async function savePortfolioDraft(portfolio: PortfolioState) {
  return postJson<Pick<PortfolioRecord, 'slug' | 'status' | 'updatedAt'>>('/api/portfolio/draft', { portfolio })
}

export async function checkPortfolioSlug(slug: string) {
  const response = await fetch(apiUrl(`/api/portfolio/check-slug?${new URLSearchParams({ slug })}`), {
    credentials: 'include',
    cache: 'no-store',
  })
  return readJson<{ slug: string; available: boolean }>(response)
}

export async function publishPortfolio(portfolio: PortfolioState, slug: string) {
  return postJson<PortfolioRecord>('/api/portfolio/publish', { portfolio, slug })
}

export async function changePortfolioSlug(slug: string, confirmed: boolean) {
  return postJson<Pick<PortfolioRecord, 'slug' | 'status' | 'updatedAt'>>('/api/portfolio/slug', { slug, confirmed })
}

export async function unpublishPortfolio() {
  return postJson<Pick<PortfolioRecord, 'slug' | 'status' | 'updatedAt'>>('/api/portfolio/unpublish', {})
}

export async function getPublicPortfolio(slug: string) {
  const response = await fetch(apiUrl(`/api/public/portfolios/${encodeURIComponent(slug)}`), { cache: 'no-store' })
  return readJson<PortfolioRecord>(response)
}
