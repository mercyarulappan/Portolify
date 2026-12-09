import { apiUrl } from '../api'

export type CustomTemplateRecord = {
  id: string
  name: string
  description: string
  category: string
  previewUrl: string
  previewVideoUrl?: string
  previewImageUrls?: string[]
  entryPath: string
  createdAt: string
  syncProfile: boolean
  supportedSizes: Array<'mobile' | 'tablet' | 'desktop'>
}

async function readError(response: Response) {
  try {
    const body = await response.json() as { error?: string }
    if (body.error) return body.error
  } catch {
    return `Request failed (${response.status}).`
  }
  return `Request failed (${response.status}).`
}

export async function listCustomTemplates() {
  const response = await fetch(apiUrl('/api/templates'))
  if (!response.ok) throw new Error(await readError(response))
  const payload = await response.json() as unknown
  if (!Array.isArray(payload)) throw new Error('The template service returned an invalid catalog.')
  return payload as CustomTemplateRecord[]
}

export async function uploadCustomTemplate(file: File, metadata: { name: string; category: string; description: string }) {
  const params = new URLSearchParams(metadata)
  const response = await fetch(apiUrl(`/api/admin/templates?${params.toString()}`), {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/zip' },
    body: file,
  })
  if (!response.ok) throw new Error(await readError(response))
  return await response.json() as CustomTemplateRecord
}

export async function uploadCustomTemplatePreviewVideo(id: string, file: File) {
  const extension = file.name.toLowerCase().split('.').pop()
  if (extension !== 'mp4' && extension !== 'webm') throw new Error('Preview video must be an MP4 or WebM file.')
  const response = await fetch(apiUrl(`/api/admin/templates/${encodeURIComponent(id)}/preview-video`), {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': extension === 'mp4' ? 'video/mp4' : 'video/webm' },
    body: file,
  })
  if (!response.ok) throw new Error(await readError(response))
  return await response.json() as CustomTemplateRecord
}

export async function uploadCustomTemplatePreviewImage(id: string, file: File) {
  const mimeMap: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif' }
  const extension = file.name.toLowerCase().split('.').pop() || ''
  const contentType = mimeMap[extension]
  if (!contentType) throw new Error('Preview image must be PNG, JPG, WebP, or GIF.')
  const response = await fetch(apiUrl(`/api/admin/templates/${encodeURIComponent(id)}/preview-image`), {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': contentType },
    body: file,
  })
  if (!response.ok) throw new Error(await readError(response))
  return await response.json() as CustomTemplateRecord
}

export async function deleteCustomTemplate(id: string) {
  const response = await fetch(apiUrl(`/api/admin/templates/${encodeURIComponent(id)}`), {
    method: 'DELETE',
    credentials: 'include',
  })
  if (!response.ok) throw new Error(await readError(response))
}

export async function downloadCustomTemplate(id: string) {
  const response = await fetch(apiUrl(`/api/templates/${encodeURIComponent(id)}/download`), { credentials: 'include' })
  if (!response.ok) throw new Error(await readError(response))
  const blob = await response.blob()
  const contentDisposition = response.headers.get('Content-Disposition') || ''
  const filename = contentDisposition.match(/filename="([^"]+)"/)?.[1] ?? `${id}.zip`
  return { blob, filename }
}
