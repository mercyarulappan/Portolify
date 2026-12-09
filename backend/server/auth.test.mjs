import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { createAuthService } from './auth.mjs'

test('Google sessions assign admin role and enforce the original seven-day trial', async (context) => {
  const dataRoot = await mkdtemp(join(tmpdir(), 'portfolify-auth-'))
  const envKeys = ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'PORTFOLIFY_SESSION_SECRET', 'PORTFOLIFY_PUBLIC_URL', 'GOOGLE_REDIRECT_URI', 'PORTFOLIFY_ADMIN_EMAILS']
  const previousEnvironment = Object.fromEntries(envKeys.map((key) => [key, process.env[key]]))
  const originalFetch = globalThis.fetch
  const originalNow = Date.now
  const fixedNow = originalNow()
  let identityEmail = 'trial@example.com'
  Date.now = () => fixedNow
  Object.assign(process.env, {
    GOOGLE_CLIENT_ID: 'test-client-id',
    GOOGLE_CLIENT_SECRET: 'test-client-secret',
    PORTFOLIFY_SESSION_SECRET: 'test-session-secret-with-more-than-32-bytes',
    PORTFOLIFY_PUBLIC_URL: 'http://localhost:5173',
    GOOGLE_REDIRECT_URI: 'http://localhost:5173/auth/callback',
    PORTFOLIFY_ADMIN_EMAILS: 'admin@example.com',
  })
  globalThis.fetch = async (input) => {
    const url = new URL(String(input))
    if (url.hostname === 'oauth2.googleapis.com' && url.pathname === '/tokeninfo') {
      return new Response(JSON.stringify({
        aud: 'test-client-id',
        iss: 'https://accounts.google.com',
        email: identityEmail,
        email_verified: true,
        exp: String(Math.floor(fixedNow / 1000) + 3600),
        name: 'Test User',
      }), { status: 200 })
    }
    if (url.hostname === 'oauth2.googleapis.com' && url.pathname === '/token') {
      return new Response(JSON.stringify({ id_token: 'verified-test-token' }), { status: 200 })
    }
    throw new Error(`Unexpected authentication request: ${url}`)
  }
  context.after(async () => {
    Date.now = originalNow
    globalThis.fetch = originalFetch
    for (const key of envKeys) {
      if (previousEnvironment[key] === undefined) delete process.env[key]
      else process.env[key] = previousEnvironment[key]
    }
    await rm(dataRoot, { recursive: true, force: true })
  })

  const auth = createAuthService(dataRoot)
  const unverifiedLogin = await auth.beginLogin('/editor')
  const unverifiedCallback = new URL('http://localhost:5173/auth/callback')
  unverifiedCallback.searchParams.set('state', new URL(unverifiedLogin.location).searchParams.get('state'))
  unverifiedCallback.searchParams.set('code', 'one-time-code')
  await assert.rejects(() => auth.finishLogin(unverifiedCallback, { headers: { cookie: '' } }), /state could not be verified/)

  async function signIn(email) {
    identityEmail = email
    const login = await auth.beginLogin('/editor')
    const destination = new URL(login.location)
    const callback = new URL('http://localhost:5173/auth/callback')
    callback.searchParams.set('state', destination.searchParams.get('state'))
    callback.searchParams.set('code', 'one-time-code')
    return auth.finishLogin(callback, { headers: { cookie: login.stateCookie.split(';')[0] } })
  }

  const userLogin = await signIn('trial@example.com')
  const userSession = await auth.getSession({ headers: { cookie: userLogin.cookie.split(';')[0] } })
  assert.equal(userSession.role, 'user')
  assert.equal(userSession.canEdit, true)
  assert.equal(userSession.trial.expiresAt - userSession.trial.startedAt, 7 * 24 * 60 * 60 * 1000)
  assert.equal(userLogin.returnTo, '/editor')

  const adminLogin = await signIn('admin@example.com')
  const adminSession = await auth.getSession({ headers: { cookie: adminLogin.cookie.split(';')[0] } })
  assert.equal(adminSession.role, 'admin')
  assert.equal(adminSession.canEdit, true)
  assert.equal(adminSession.trial, null)

  Date.now = () => userSession.trial.expiresAt + 1
  const expiredSession = await auth.getSession({ headers: { cookie: userLogin.cookie.split(';')[0] } })
  assert.equal(expiredSession.canEdit, false)
  assert.equal(expiredSession.trial.expired, true)
})
