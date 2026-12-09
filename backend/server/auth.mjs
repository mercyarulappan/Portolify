import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const sessionCookieName = 'portfolify_session'
const oauthCookiePrefix = 'portfolify_oauth_'
const sessionDurationMs = 14 * 24 * 60 * 60 * 1000
const trialDurationMs = 7 * 24 * 60 * 60 * 1000
const oauthStateDurationMs = 10 * 60 * 1000

function safeEqual(left, right) {
  const leftBuffer = Buffer.from(left)
  const rightBuffer = Buffer.from(right)
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer)
}

function readCookie(request, name) {
  const cookieHeader = request.headers.cookie || ''
  for (const part of cookieHeader.split(';')) {
    const [key, ...value] = part.trim().split('=')
    if (key === name) return value.join('=')
  }
  return ''
}

function normalizeReturnTo(value) {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return '/'
  return value
}

export function createAuthService(dataRoot) {
  const trialPath = join(dataRoot, 'trials.json')
  let trialMutation = Promise.resolve()

  function getOAuthConfig() {
    const clientId = process.env.GOOGLE_CLIENT_ID
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET
    const sessionSecret = process.env.PORTFOLIFY_SESSION_SECRET
    const publicUrl = process.env.PORTFOLIFY_PUBLIC_URL
    if (!clientId || !clientSecret || !sessionSecret || !publicUrl) {
      return { error: 'Google sign-in is not configured on this server.' }
    }
    if (Buffer.byteLength(sessionSecret) < 32) {
      return { error: 'PORTFOLIFY_SESSION_SECRET must be at least 32 bytes.' }
    }
    let parsedPublicUrl
    try {
      parsedPublicUrl = new URL(publicUrl)
    } catch {
      return { error: 'PORTFOLIFY_PUBLIC_URL must be an absolute HTTP or HTTPS URL.' }
    }
    if (parsedPublicUrl.protocol !== 'https:' && parsedPublicUrl.hostname !== 'localhost') {
      return { error: 'PORTFOLIFY_PUBLIC_URL must use HTTPS outside localhost.' }
    }
    const redirectUri = process.env.GOOGLE_REDIRECT_URI || new URL('/auth/callback', parsedPublicUrl).toString()
    return { clientId, clientSecret, sessionSecret, publicUrl: parsedPublicUrl, redirectUri }
  }

  function adminEmails() {
    return new Set((process.env.PORTFOLIFY_ADMIN_EMAILS || '')
      .split(',')
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean))
  }

  async function readTrials() {
    try {
      const value = JSON.parse(await readFile(trialPath, 'utf8'))
      if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Trial data must be an object.')
      return value
    } catch (error) {
      if (error?.code === 'ENOENT') return {}
      throw error
    }
  }

  function withTrialLock(operation) {
    const result = trialMutation.then(operation)
    trialMutation = result.then(() => undefined, () => undefined)
    return result
  }

  async function getOrCreateTrial(email) {
    const emailKey = createHmac('sha256', process.env.PORTFOLIFY_SESSION_SECRET)
      .update(email)
      .digest('hex')
    return withTrialLock(async () => {
      const trials = await readTrials()
      if (trials[emailKey]) return trials[emailKey]
      const startedAt = Date.now()
      const trial = { startedAt, expiresAt: startedAt + trialDurationMs }
      await mkdir(dataRoot, { recursive: true })
      const temporaryPath = `${trialPath}.${randomBytes(8).toString('hex')}.tmp`
      await writeFile(temporaryPath, JSON.stringify({ ...trials, [emailKey]: trial }, null, 2), 'utf8')
      await rename(temporaryPath, trialPath)
      return trial
    })
  }

  function sessionCookie(user) {
    const config = getOAuthConfig()
    if (config.error) throw new Error(config.error)
    const now = Date.now()
    const payload = Buffer.from(JSON.stringify({
      email: user.email,
      name: user.name,
      issuedAt: now,
      expiresAt: now + sessionDurationMs,
    })).toString('base64url')
    const signature = createHmac('sha256', config.sessionSecret).update(payload).digest('base64url')
    const secure = config.publicUrl.protocol === 'https:' ? '; Secure' : ''
    return `${sessionCookieName}=${payload}.${signature}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${Math.floor(sessionDurationMs / 1000)}${secure}`
  }

  async function beginLogin(returnTo) {
    const config = getOAuthConfig()
    if (config.error) throw Object.assign(new Error(config.error), { status: 503 })
    const now = Date.now()
    const state = randomBytes(32).toString('base64url')
    const stateCookieName = `${oauthCookiePrefix}${state}`
    const statePayload = Buffer.from(JSON.stringify({
      state,
      returnTo: normalizeReturnTo(returnTo),
      expiresAt: now + oauthStateDurationMs,
    })).toString('base64url')
    const stateSignature = createHmac('sha256', config.sessionSecret).update(statePayload).digest('base64url')
    const secure = config.publicUrl.protocol === 'https:' ? '; Secure' : ''
    const authorization = new URL('https://accounts.google.com/o/oauth2/v2/auth')
    authorization.search = new URLSearchParams({
      client_id: config.clientId,
      redirect_uri: config.redirectUri,
      response_type: 'code',
      scope: 'openid email profile',
      state,
      prompt: 'select_account',
    }).toString()
    return {
      location: authorization.toString(),
      stateCookie: `${stateCookieName}=${statePayload}.${stateSignature}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${Math.floor(oauthStateDurationMs / 1000)}${secure}`,
    }
  }

  async function finishLogin(url, request) {
    const config = getOAuthConfig()
    if (config.error) throw Object.assign(new Error(config.error), { status: 503 })
    const state = url.searchParams.get('state') || ''
    if (!/^[\w-]{30,64}$/.test(state)) {
      throw Object.assign(new Error('Google sign-in expired. Please try again.'), { status: 400 })
    }
    const stateCookieName = `${oauthCookiePrefix}${state}`
    const stateToken = readCookie(request, stateCookieName)
    const separator = stateToken.lastIndexOf('.')
    if (separator <= 0) throw Object.assign(new Error('Google sign-in state could not be verified. Please try again.'), { status: 400 })
    const statePayload = stateToken.slice(0, separator)
    const suppliedSignature = stateToken.slice(separator + 1)
    const expectedSignature = createHmac('sha256', config.sessionSecret).update(statePayload).digest('base64url')
    if (!safeEqual(suppliedSignature, expectedSignature)) {
      throw Object.assign(new Error('Google sign-in state could not be verified. Please try again.'), { status: 400 })
    }
    let stateRecord
    try {
      stateRecord = JSON.parse(Buffer.from(statePayload, 'base64url').toString('utf8'))
    } catch {
      throw Object.assign(new Error('Google sign-in state could not be verified. Please try again.'), { status: 400 })
    }
    if (stateRecord.state !== state || !Number.isFinite(stateRecord.expiresAt) || stateRecord.expiresAt <= Date.now()) {
      throw Object.assign(new Error('Google sign-in expired. Please try again.'), { status: 400 })
    }
    const authorizationCode = url.searchParams.get('code')
    if (!authorizationCode) throw Object.assign(new Error('Google did not return an authorization code.'), { status: 400 })

    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code: authorizationCode,
        client_id: config.clientId,
        client_secret: config.clientSecret,
        redirect_uri: config.redirectUri,
        grant_type: 'authorization_code',
      }),
    })
    if (!tokenResponse.ok) throw Object.assign(new Error('Google could not complete sign-in.'), { status: 401 })
    const tokenPayload = await tokenResponse.json()
    if (typeof tokenPayload.id_token !== 'string') throw Object.assign(new Error('Google did not return a verified identity.'), { status: 401 })

    const tokenInfoUrl = new URL('https://oauth2.googleapis.com/tokeninfo')
    tokenInfoUrl.searchParams.set('id_token', tokenPayload.id_token)
    const identityResponse = await fetch(tokenInfoUrl)
    if (!identityResponse.ok) throw Object.assign(new Error('Google identity verification failed.'), { status: 401 })
    const identity = await identityResponse.json()
    const issuerIsValid = identity.iss === 'accounts.google.com' || identity.iss === 'https://accounts.google.com'
    if (identity.aud !== config.clientId || !issuerIsValid || (identity.email_verified !== 'true' && identity.email_verified !== true) || Number(identity.exp) * 1000 <= Date.now()) {
      throw Object.assign(new Error('Google returned an invalid or unverified account.'), { status: 401 })
    }
    const email = String(identity.email || '').trim().toLowerCase()
    if (!email || email.length > 254) throw Object.assign(new Error('Google did not provide a valid email address.'), { status: 401 })

    const user = { email, name: String(identity.name || identity.given_name || email).slice(0, 120) }
    if (!adminEmails().has(email)) await getOrCreateTrial(email)
    const secure = config.publicUrl.protocol === 'https:' ? '; Secure' : ''
    return {
      user,
      cookie: sessionCookie(user),
      stateCookie: `${stateCookieName}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0${secure}`,
      returnTo: normalizeReturnTo(stateRecord.returnTo),
    }
  }

  async function getSession(request) {
    const token = readCookie(request, sessionCookieName)
    if (!token) return null
    const separator = token.lastIndexOf('.')
    if (separator <= 0) return null
    const payload = token.slice(0, separator)
    const suppliedSignature = token.slice(separator + 1)
    const config = getOAuthConfig()
    if (config.error) return null
    const expectedSignature = createHmac('sha256', config.sessionSecret).update(payload).digest('base64url')
    if (!safeEqual(suppliedSignature, expectedSignature)) return null

    let signedInUser
    try {
      signedInUser = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
    } catch {
      return null
    }
    if (typeof signedInUser.email !== 'string' || !Number.isFinite(signedInUser.expiresAt) || signedInUser.expiresAt <= Date.now()) return null
    const email = signedInUser.email.toLowerCase()
    if (adminEmails().has(email)) return { email, name: signedInUser.name, role: 'admin', canEdit: true, trial: null }
    const trial = await getOrCreateTrial(email)
    const expired = trial.expiresAt <= Date.now()
    return {
      email,
      name: signedInUser.name,
      role: 'user',
      canEdit: !expired,
      trial: { startedAt: trial.startedAt, expiresAt: trial.expiresAt, expired },
    }
  }

  function clearCookie() {
    const config = getOAuthConfig()
    const secure = !config.error && config.publicUrl.protocol === 'https:' ? '; Secure' : ''
    return `${sessionCookieName}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0${secure}`
  }

  return { beginLogin, finishLogin, getSession, clearCookie }
}
