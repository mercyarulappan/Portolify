import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { normalizedPortfolio } from './portfolio-content.mjs'

const reservedSlugs = new Set([
  'admin', 'api', 'auth', 'dashboard', 'editor', 'p', 'publish', 'templates',
  'theme', 'assets', 'favicon', 'robots', 'sitemap',
])

function fail(status, message) {
  throw Object.assign(new Error(message), { status })
}

export function normalizeSlug(value) {
  if (typeof value !== 'string') fail(400, 'Enter a portfolio address.')
  const slug = value.trim().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-').replace(/^-|-$/g, '')
  if (!slug) fail(400, 'The portfolio address must contain letters or numbers.')
  if (slug.length > 60) fail(400, 'The portfolio address must be 60 characters or fewer.')
  if (reservedSlugs.has(slug)) fail(400, 'That portfolio address is reserved.')
  return slug
}

function validatePortfolio(value) {
  const portfolio = normalizedPortfolio(value)
  if (!portfolio.name.trim()) fail(400, 'Add your name before publishing.')
  if (!portfolio.headline.trim()) fail(400, 'Add a headline before publishing.')
  return portfolio
}

async function readRecords(filePath) {
  try {
    const records = JSON.parse(await readFile(filePath, 'utf8'))
    if (!Array.isArray(records)) throw new Error('Portfolio data must be an array.')
    return records
  } catch (error) {
    if (error?.code === 'ENOENT') return []
    throw error
  }
}

function ownerRecord(records, email) {
  return records.find((record) => record.ownerEmail === email.toLowerCase())
}

function publicRecord(record) {
  if (!record || record.status !== 'PUBLISHED' || !record.portfolio) return null
  return {
    slug: record.slug,
    status: record.status,
    portfolio: record.portfolio,
    publishedAt: record.publishedAt,
    updatedAt: record.updatedAt,
  }
}

export function createPortfolioStore(filePath) {
  let mutation = Promise.resolve()

  function withLock(operation) {
    const result = mutation.then(operation)
    mutation = result.then(() => undefined, () => undefined)
    return result
  }

  async function save(records) {
    await mkdir(dirname(filePath), { recursive: true })
    const temporaryPath = `${filePath}.${randomUUID()}.tmp`
    await writeFile(temporaryPath, JSON.stringify(records, null, 2), 'utf8')
    await rename(temporaryPath, filePath)
  }

  async function readOwner(email) {
    const records = await readRecords(filePath)
    const record = ownerRecord(records, email)
    if (!record) return null
    return {
      slug: record.slug,
      status: record.status,
      draft: record.draftPortfolio ?? record.portfolio ?? null,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
      publishedAt: record.publishedAt ?? null,
    }
  }

  async function checkSlug(value, email) {
    const slug = normalizeSlug(value)
    const records = await readRecords(filePath)
    const current = ownerRecord(records, email)
    return {
      slug,
      available: !records.some((record) => record.slug === slug && record.id !== current?.id),
    }
  }

  async function saveDraft(email, value) {
    const portfolio = validatePortfolio(value)
    return withLock(async () => {
      const records = await readRecords(filePath)
      const current = ownerRecord(records, email)
      const baseSlug = current?.slug || normalizeSlug(portfolio.name)
      let slug = baseSlug
      if (!current) {
        const base = slug
        let suffix = 2
        while (records.some((record) => record.slug === slug)) slug = `${base.slice(0, 60 - String(suffix).length - 1)}-${suffix++}`
      }
      const now = new Date().toISOString()
      const record = {
        id: current?.id || randomUUID(),
        ownerEmail: email.toLowerCase(),
        slug,
        status: current?.status || 'DRAFT',
        portfolio: current?.portfolio ?? null,
        draftPortfolio: portfolio,
        publishedAt: current?.publishedAt ?? null,
        createdAt: current?.createdAt || now,
        updatedAt: now,
      }
      const next = current ? records.map((item) => item.id === current.id ? record : item) : [...records, record]
      await save(next)
      return { slug: record.slug, status: record.status, updatedAt: record.updatedAt }
    })
  }

  async function publish(email, value, requestedSlug) {
    const portfolio = validatePortfolio(value)
    return withLock(async () => {
      const records = await readRecords(filePath)
      const current = ownerRecord(records, email)
      const explicitSlug = typeof requestedSlug === 'string' && requestedSlug.trim().length > 0
      let slug = explicitSlug ? normalizeSlug(requestedSlug) : current?.slug || normalizeSlug(portfolio.name)
      if (!explicitSlug && !current) {
        const baseSlug = slug
        let suffix = 2
        while (records.some((record) => record.slug === slug)) slug = `${baseSlug.slice(0, 60 - String(suffix).length - 1)}-${suffix++}`
      }
      if (records.some((record) => record.slug === slug && record.id !== current?.id)) {
        fail(409, 'That portfolio address is already in use. Choose another address.')
      }
      const now = new Date().toISOString()
      const record = {
        id: current?.id || randomUUID(),
        ownerEmail: email.toLowerCase(),
        slug,
        status: 'PUBLISHED',
        portfolio,
        draftPortfolio: portfolio,
        publishedAt: now,
        createdAt: current?.createdAt || now,
        updatedAt: now,
      }
      const next = current ? records.map((item) => item.id === current.id ? record : item) : [...records, record]
      await save(next)
      return publicRecord(record)
    })
  }

  async function updateSlug(email, value, confirmed) {
    const slug = normalizeSlug(value)
    return withLock(async () => {
      const records = await readRecords(filePath)
      const current = ownerRecord(records, email)
      if (!current) fail(404, 'Save or publish your portfolio before changing its address.')
      if (current.status === 'PUBLISHED' && slug !== current.slug && confirmed !== true) {
        fail(409, 'Confirm the address change before updating a published portfolio.')
      }
      if (records.some((record) => record.slug === slug && record.id !== current.id)) {
        fail(409, 'That portfolio address is already in use. Choose another address.')
      }
      const updated = { ...current, slug, updatedAt: new Date().toISOString() }
      await save(records.map((record) => record.id === current.id ? updated : record))
      return { slug: updated.slug, status: updated.status, updatedAt: updated.updatedAt }
    })
  }

  async function unpublish(email) {
    return withLock(async () => {
      const records = await readRecords(filePath)
      const current = ownerRecord(records, email)
      if (!current) fail(404, 'No portfolio has been published yet.')
      const updated = { ...current, status: 'UNPUBLISHED', updatedAt: new Date().toISOString() }
      await save(records.map((record) => record.id === current.id ? updated : record))
      return { slug: updated.slug, status: updated.status, updatedAt: updated.updatedAt }
    })
  }

  async function readPublic(slug) {
    const record = (await readRecords(filePath)).find((item) => item.slug === slug)
    return publicRecord(record)
  }

  return { readOwner, checkSlug, saveDraft, publish, updateSlug, unpublish, readPublic }
}
