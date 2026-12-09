import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { createPortfolioStore, normalizeSlug } from './portfolios.mjs'

const temporaryDirectory = await mkdtemp(join(tmpdir(), 'portfolify-portfolios-'))
const store = createPortfolioStore(join(temporaryDirectory, 'portfolios.json'))
after(async () => rm(temporaryDirectory, { recursive: true, force: true }))

function portfolio(name, overrides = {}) {
  return {
    name,
    headline: 'Designer and developer',
    templateId: 'atelier',
    design: {},
    sections: [],
    ...overrides,
  }
}

test('normalizes slugs and rejects reserved or empty addresses', () => {
  assert.equal(normalizeSlug('  Zoë Example  '), 'zoe-example')
  assert.throws(() => normalizeSlug('api'), { status: 400 })
  assert.throws(() => normalizeSlug('---'), { status: 400 })
})

test('requires a profile name and headline before saving or publishing', async () => {
  await assert.rejects(store.saveDraft('invalid@example.com', portfolio('')), { status: 400 })
  await assert.rejects(store.publish('invalid@example.com', portfolio('Valid Name', { headline: ' ' })), { status: 400 })
})

test('isolates ownership, publishes a snapshot, and hides unpublished portfolios', async () => {
  const draft = await store.saveDraft('owner@example.com', portfolio('Owner One'))
  assert.equal(draft.status, 'DRAFT')
  const published = await store.publish('owner@example.com', portfolio('Owner One'), draft.slug)
  assert.equal(published.status, 'PUBLISHED')
  assert.equal((await store.readPublic(draft.slug)).portfolio.name, 'Owner One')

  await store.saveDraft('owner@example.com', portfolio('Updated Draft'))
  assert.equal((await store.readPublic(draft.slug)).portfolio.name, 'Owner One')
  assert.equal((await store.readOwner('OWNER@example.com')).draft.name, 'Updated Draft')
  assert.equal(await store.readOwner('other@example.com'), null)

  await assert.rejects(store.publish('other@example.com', portfolio('Other'), draft.slug), { status: 409 })
  await store.unpublish('owner@example.com')
  assert.equal(await store.readPublic(draft.slug), null)
})

test('requires confirmation to change a live address and enforces unique slugs', async () => {
  const first = await store.publish('first@example.com', portfolio('First'), 'first-person')
  await store.publish('second@example.com', portfolio('Second'), 'second-person')
  await assert.rejects(store.updateSlug('first@example.com', 'second-person', true), { status: 409 })
  await assert.rejects(store.updateSlug('first@example.com', 'first-updated', false), { status: 409 })
  const changed = await store.updateSlug('first@example.com', 'first-updated', true)
  assert.equal(changed.slug, 'first-updated')
  assert.equal(await store.readPublic(first.slug), null)
  assert.equal((await store.readPublic(changed.slug)).status, 'PUBLISHED')
})
