import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isSameOriginRequest } from './origin.mjs'

test('accepts the configured app origin behind a development proxy', () => {
  const request = { headers: { origin: 'http://localhost:5173', host: 'localhost:4174' } }
  assert.equal(isSameOriginRequest(request, 'http://localhost:5173'), true)
})

test('rejects a different origin and missing origin', () => {
  assert.equal(isSameOriginRequest(
    { headers: { origin: 'https://attacker.example', host: 'localhost:4174' } },
    'http://localhost:5173',
  ), false)
  assert.equal(isSameOriginRequest({ headers: { host: 'localhost:4174' } }, 'http://localhost:5173'), false)
})
