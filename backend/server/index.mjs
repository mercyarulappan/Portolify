import { createServer } from 'node:http'
import { initDatabase } from './db.mjs'
import { createReadStream } from 'node:fs'
import { mkdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { dirname, extname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { existsSync } from 'node:fs'
import JSZip from 'jszip'
import { createAuthService } from './auth.mjs'
import { isSameOriginRequest } from './origin.mjs'
import { createPortfolioStore } from './portfolios.mjs'

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const localEnvPath = join(projectRoot, '.env')
if (existsSync(localEnvPath)) process.loadEnvFile(localEnvPath)
const dataRoot = resolve(process.env.PORTFOLIFY_TEMPLATE_DATA || join(projectRoot, '.portfolify-data', 'templates'))
const publicRoot = join(dataRoot, 'sites')
const archiveRoot = join(dataRoot, 'archives')
const manifestPath = join(dataRoot, 'manifest.json')
const distRoot = join(projectRoot, 'dist')
const port = Number(process.env.PORTFOLIFY_API_PORT || process.env.PORT || 4174)
const maxArchiveBytes = 20 * 1024 * 1024
const maxPreviewVideoBytes = 20 * 1024 * 1024
const maxExpandedBytes = 100 * 1024 * 1024
const maxFileBytes = 50 * 1024 * 1024
const maxArchiveFiles = 5000
const editableTemplateIds = new Set(['atelier', 'kinetix', 'monograph', 'tensor', 'metric', 'folio'])
let manifestMutation = Promise.resolve()
const auth = createAuthService(dataRoot)
const portfolioDataPath = resolve(process.env.PORTFOLIFY_PORTFOLIO_DATA || join(projectRoot, '.portfolify-data', 'portfolios.json'))
const portfolios = createPortfolioStore(portfolioDataPath)

const mimeTypes = {
  '.avif': 'image/avif',
  '.css': 'text/css; charset=utf-8',
  '.gif': 'image/gif',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
  '.otf': 'font/otf',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
  '.wasm': 'application/wasm',
  '.webm': 'video/webm',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
}

function sendJson(response, status, value) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' })
  response.end(JSON.stringify(value))
}

function sendError(response, status, message) {
  sendJson(response, status, { error: message })
}

async function readManifest() {
  try {
    const content = await readFile(manifestPath, 'utf8')
    const value = JSON.parse(content)
    if (!Array.isArray(value)) throw new Error('Template manifest must be an array.')
    return value
  } catch (error) {
    if (error?.code === 'ENOENT') return []
    throw error
  }
}

async function saveManifest(templates) {
  const tempPath = `${manifestPath}.${randomUUID()}.tmp`
  await writeFile(tempPath, JSON.stringify(templates, null, 2), 'utf8')
  await rename(tempPath, manifestPath)
}

function withManifestLock(operation) {
  const result = manifestMutation.then(operation)
  manifestMutation = result.then(() => undefined, () => undefined)
  return result
}

function publicRecord(record) {
  return {
    id: record.id,
    name: record.name,
    description: record.description,
    category: record.category,
    previewUrl: `/template-user/${record.id}/${record.entryPath.split('/').map(encodeURIComponent).join('/')}`,
    previewVideoUrl: record.previewVideoPath ? `/template-user/${record.id}/${encodeURIComponent(record.previewVideoPath)}` : undefined,
    previewImageUrls: Array.isArray(record.previewImagePaths) && record.previewImagePaths.length
      ? record.previewImagePaths.map((p) => `/template-user/${record.id}/${encodeURIComponent(p)}`)
      : undefined,
    entryPath: record.entryPath,
    createdAt: record.createdAt,
    syncProfile: true,
    supportedSizes: ['mobile', 'tablet', 'desktop'],
  }
}

async function readRequestBody(request, limit, limitMessage) {
  const chunks = []
  let length = 0
  for await (const chunk of request) {
    length += chunk.length
    if (length > limit) {
      const message = limitMessage || (limit === maxArchiveBytes ? 'ZIP file is larger than the 20 MB upload limit.' : `Request body exceeds the ${Math.floor(limit / 1024 / 1024)} MB limit.`)
      throw Object.assign(new Error(message), { status: 413 })
    }
    chunks.push(chunk)
  }
  return Buffer.concat(chunks, length)
}

function safeArchivePath(rawName) {
  const normalized = rawName.replace(/\\/g, '/')
  const segments = normalized.split('/')
  if (!normalized || normalized.startsWith('/') || /^[a-zA-Z]:/.test(normalized) || segments.some((segment) => segment === '..')) {
    throw Object.assign(new Error('ZIP contains an unsafe file path.'), { status: 400 })
  }
  return segments.filter((segment) => segment !== '.').join('/')
}

function findEntryPath(filePaths) {
  if (filePaths.includes('index.html')) return 'index.html'
  for (const root of ['dist', 'build', 'public']) {
    if (filePaths.includes(`${root}/index.html`)) return `${root}/index.html`
  }
  const nestedIndexes = filePaths.filter((filePath) => filePath.endsWith('/index.html'))
  if (nestedIndexes.length === 1) return nestedIndexes[0]
  throw Object.assign(new Error('ZIP must contain index.html at its root, in dist/ or build/, or in one project folder.'), { status: 400 })
}

async function storeTemplate(request, url) {
  if (!String(request.headers['content-type'] || '').startsWith('application/zip')) return { status: 415, error: 'Upload a ZIP archive using application/zip.' }

  const name = (url.searchParams.get('name') || '').trim()
  const category = (url.searchParams.get('category') || '').trim()
  const description = (url.searchParams.get('description') || '').trim()
  if (!name || name.length > 70 || !category || category.length > 40 || !description || description.length > 240) {
    return { status: 400, error: 'Name, category, or description is missing or exceeds its length limit.' }
  }

  const archiveBuffer = await readRequestBody(request, maxArchiveBytes)
  if (!archiveBuffer.length) return { status: 400, error: 'The uploaded ZIP is empty.' }
  let archive
  try {
    archive = await JSZip.loadAsync(archiveBuffer)
  } catch {
    throw Object.assign(new Error('The uploaded file is not a valid ZIP archive.'), { status: 400 })
  }
  const entries = Object.values(archive.files).filter((entry) => !entry.dir)
  if (!entries.length) return { status: 400, error: 'The ZIP archive does not contain any files.' }
  if (entries.length > maxArchiveFiles) {
    return { status: 400, error: `ZIP contains ${entries.length} files; the limit is ${maxArchiveFiles}. Upload only the production build and exclude node_modules, .git, and source files.` }
  }

  const safeEntries = entries.map((entry) => ({ entry, filePath: safeArchivePath(entry.unsafeOriginalName || entry.name) }))
  const entryPath = findEntryPath(safeEntries.map(({ filePath }) => filePath))
  const templateId = `custom-${randomUUID()}`
  const templateRoot = join(publicRoot, templateId)
  let totalExpandedBytes = 0

  try {
    await mkdir(publicRoot, { recursive: true })
    await mkdir(templateRoot, { recursive: true })
    for (const { entry, filePath } of safeEntries) {
      const declaredSize = entry._data?.uncompressedSize
      if (typeof declaredSize === 'number' && declaredSize > maxFileBytes) throw Object.assign(new Error(`ZIP file exceeds the 50 MB per-file limit: ${filePath}`), { status: 400 })
      const outputPath = resolve(templateRoot, ...filePath.split('/'))
      const outputRelative = relative(templateRoot, outputPath)
      if (outputRelative.startsWith(`..${sep}`) || outputRelative === '..') throw Object.assign(new Error('ZIP contains an unsafe file path.'), { status: 400 })
      await mkdir(dirname(outputPath), { recursive: true })
      const contents = await entry.async('nodebuffer')
      totalExpandedBytes += contents.length
      if (contents.length > maxFileBytes || totalExpandedBytes > maxExpandedBytes) throw Object.assign(new Error('Expanded ZIP contents exceed the allowed size.'), { status: 400 })
      await writeFile(outputPath, contents, { flag: 'wx' })
    }

    await mkdir(archiveRoot, { recursive: true })
    const archivePath = join(archiveRoot, `${templateId}.zip`)
    await writeFile(archivePath, archiveBuffer, { flag: 'wx' })
    const record = { id: templateId, name, category, description, entryPath, syncProfile: true, createdAt: new Date().toISOString() }
    try {
      await withManifestLock(async () => {
        const templates = await readManifest()
        await saveManifest([...templates, record])
      })
    } catch (error) {
      await rm(templateRoot, { recursive: true, force: true })
      await rm(archivePath, { force: true })
      throw error
    }
    return { status: 201, record: publicRecord(record) }
  } catch (error) {
    await rm(templateRoot, { recursive: true, force: true })
    await rm(join(archiveRoot, `${templateId}.zip`), { force: true })
    throw error
  }
}

async function storeTemplatePreviewVideo(request, id) {
  const contentType = String(request.headers['content-type'] || '').split(';', 1)[0].trim().toLowerCase()
  const extension = contentType === 'video/mp4' ? 'mp4' : contentType === 'video/webm' ? 'webm' : ''
  if (!extension) return { status: 415, error: 'Preview video must be an MP4 or WebM file.' }
  const templates = await readManifest()
  if (!templates.some((template) => template.id === id)) return { status: 404, error: 'Template not found.' }
  const videoBuffer = await readRequestBody(request, maxPreviewVideoBytes, 'Preview video exceeds the 20 MB upload limit.')
  if (!videoBuffer.length) return { status: 400, error: 'The preview video is empty.' }

  const previewVideoPath = `__preview-${randomUUID()}.${extension}`
  const targetPath = join(publicRoot, id, previewVideoPath)
  await writeFile(targetPath, videoBuffer, { flag: 'wx' })
  let previousPath
  let record
  try {
    await withManifestLock(async () => {
      const currentTemplates = await readManifest()
      const index = currentTemplates.findIndex((template) => template.id === id)
      if (index < 0) throw Object.assign(new Error('Template not found.'), { status: 404 })
      previousPath = currentTemplates[index].previewVideoPath
      currentTemplates[index] = { ...currentTemplates[index], previewVideoPath }
      await saveManifest(currentTemplates)
      record = publicRecord(currentTemplates[index])
    })
  } catch (error) {
    await rm(targetPath, { force: true })
    throw error
  }
  if (previousPath && /^__preview-[0-9a-f-]+\.(mp4|webm)$/i.test(previousPath)) {
    await rm(join(publicRoot, id, previousPath), { force: true })
  }
  return { status: 200, record }
}

async function storeTemplatePreviewImage(request, id) {
  const contentType = String(request.headers['content-type'] || '').split(';', 1)[0].trim().toLowerCase()
  const extMap = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif' }
  const extension = extMap[contentType] || ''
  if (!extension) return { status: 415, error: 'Preview image must be PNG, JPEG, WebP, or GIF.' }
  const templates = await readManifest()
  const existing = templates.find((template) => template.id === id)
  if (!existing) return { status: 404, error: 'Template not found.' }
  if (Array.isArray(existing.previewImagePaths) && existing.previewImagePaths.length >= 5) {
    return { status: 400, error: 'A maximum of 5 preview images is allowed per template.' }
  }
  const imageBuffer = await readRequestBody(request, 10 * 1024 * 1024, 'Preview image exceeds the 10 MB upload limit.')
  if (!imageBuffer.length) return { status: 400, error: 'The preview image is empty.' }

  const previewImagePath = `__preview-img-${randomUUID()}.${extension}`
  const targetPath = join(publicRoot, id, previewImagePath)
  await writeFile(targetPath, imageBuffer, { flag: 'wx' })
  let record
  try {
    await withManifestLock(async () => {
      const currentTemplates = await readManifest()
      const index = currentTemplates.findIndex((template) => template.id === id)
      if (index < 0) throw Object.assign(new Error('Template not found.'), { status: 404 })
      const currentPaths = Array.isArray(currentTemplates[index].previewImagePaths) ? currentTemplates[index].previewImagePaths : []
      if (currentPaths.length >= 5) throw Object.assign(new Error('A maximum of 5 preview images is allowed per template.'), { status: 400 })
      currentTemplates[index] = { ...currentTemplates[index], previewImagePaths: [...currentPaths, previewImagePath] }
      await saveManifest(currentTemplates)
      record = publicRecord(currentTemplates[index])
    })
  } catch (error) {
    await rm(targetPath, { force: true })
    throw error
  }
  return { status: 200, record }
  return { status: 200, record }
}

async function readJsonBody(request, limit = 1024 * 1024) {
  const body = await readRequestBody(request, limit)
  try {
    return JSON.parse(body.toString('utf8'))
  } catch {
    throw Object.assign(new Error('Request body must be valid JSON.'), { status: 400 })
  }
}

async function requireAdmin(request, response) {
  const session = await auth.getSession(request)
  if (session?.role === 'admin') return session
  sendError(response, session ? 403 : 401, session ? 'Admin access is required.' : 'Sign in with an admin Google account.')
  return null
}

async function requireUser(request, response) {
  const session = await auth.getSession(request)
  if (session?.email) return session
  sendError(response, 401, 'Sign in to manage your portfolio.')
  return null
}

async function validateTemplateId(portfolio) {
  if (!portfolio || typeof portfolio !== 'object' || typeof portfolio.templateId !== 'string') {
    throw Object.assign(new Error('Select an available portfolio template.'), { status: 400 })
  }
  if (!editableTemplateIds.has(portfolio.templateId)) throw Object.assign(new Error('Only the six built-in templates can be used in editable portfolios.'), { status: 400 })
}

async function serveAdminSource(request, response, pathname) {
  const decoded = pathname.split('/').map((part) => decodeURIComponent(part))
  const fileSegments = decoded.slice(2)
  if (!['side-a', 'clientstyle'].includes(fileSegments[0])) return sendError(response, 404, 'Template source file not found.')
  const root = resolve(projectRoot, 'public', 'template-source')
  const target = resolve(root, ...fileSegments)
  const targetRelative = relative(root, target)
  if (targetRelative.startsWith(`..${sep}`) || targetRelative === '..') return sendError(response, 400, 'Invalid template source path.')
  try {
    const fileStat = await stat(target)
    if (!fileStat.isFile()) return sendError(response, 404, 'Template source file not found.')
    response.writeHead(200, {
      'Content-Type': mimeTypes[extname(target).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    })
    if (request.method === 'HEAD') return response.end()
    return createReadStream(target).pipe(response)
  } catch (error) {
    if (error?.code === 'ENOENT' || error?.code === 'ENOTDIR') return sendError(response, 404, 'Template source file not found.')
    throw error
  }
}

const profileBridge = String.raw`<script>(() => {
  const textSources = new WeakMap();
  const attributeSources = new WeakMap();
  const resolve = (path) => path.replace(/^profile\./, '').split('.').reduce((value, key) => {
    if (key === '__proto__' || key === 'prototype' || key === 'constructor') return undefined;
    return value?.[key];
  }, window.__portfolifyProfile);
  const replace = (value) => String(value).replace(/\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g, (_, path) => {
    const resolved = resolve(path);
    return resolved == null ? '' : String(resolved);
  });
  const apply = () => {
    if (!document.body) return;
    const profile = window.__portfolifyProfile || {};
    const design = profile.design || {};
    window.__portfolifyDesign = design;
    const setVariable = (key, value) => {
      if (document.documentElement.style.getPropertyValue(key) !== value) {
        document.documentElement.style.setProperty(key, value);
      }
    };
    const colors = { accent: design.accent, 'page-bg': design.pageColor, 'page-fg': design.pageTextColor };
    for (const [key, value] of Object.entries(colors)) {
      if (typeof value === 'string' && /^#[\da-f]{3,8}$/i.test(value)) {
        setVariable('--portfolify-' + key, value);
      }
    }
    if (typeof design.font === 'string' && design.font.length <= 120 && /^[\w\s,"'()-]+$/.test(design.font)) {
      setVariable('--portfolify-font', design.font);
    }
    if (Number.isFinite(design.headingSize)) {
      setVariable('--portfolify-heading-size', Math.min(72, Math.max(20, design.headingSize)) + 'px');
    }
    if (['left', 'center', 'right'].includes(design.alignment)) {
      setVariable('--portfolify-alignment', design.alignment);
    }
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      if (node.parentElement?.closest('script,style')) continue;
      const source = textSources.get(node) ?? node.nodeValue ?? '';
      if (!source.includes('{{')) continue;
      textSources.set(node, source);
      const next = replace(source);
      if (next !== node.nodeValue) node.nodeValue = next;
    }
    for (const element of document.body.querySelectorAll('*')) {
      for (const attr of [...element.attributes]) {
        if (!['title', 'alt', 'aria-label', 'placeholder', 'content', 'value'].includes(attr.name.toLowerCase())) continue;
        const sources = attributeSources.get(element) || new Map();
        const source = sources.get(attr.name) ?? attr.value;
        if (!source.includes('{{')) continue;
        sources.set(attr.name, source);
        attributeSources.set(element, sources);
        const next = replace(source);
        if (next !== attr.value) element.setAttribute(attr.name, next);
      }
    }
  };
  window.addEventListener('message', (event) => {
    if (event.source !== window.parent || event.data?.type !== 'portfolify-profile') return;
    window.__portfolifyProfile = event.data;
    apply();
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', apply, { once: true });
  else apply();
  new MutationObserver(apply).observe(document.documentElement, { subtree: true, childList: true });
})();</script>`

async function serveTemplateFile(request, response, pathname) {
  const decoded = pathname.split('/').map((part) => decodeURIComponent(part))
  const [, , id, ...fileSegments] = decoded
  if (!/^custom-[0-9a-f-]{36}$/i.test(id || '') || !fileSegments.length) return sendError(response, 404, 'Template file not found.')
  const record = (await readManifest()).find((template) => template.id === id)
  if (!record) return sendError(response, 404, 'Template file not found.')
  const root = resolve(publicRoot, id)
  const target = resolve(root, ...fileSegments)
  const targetRelative = relative(root, target)
  if (targetRelative.startsWith(`..${sep}`) || targetRelative === '..') return sendError(response, 400, 'Invalid template path.')
  try {
    const fileStat = await stat(target)
    if (!fileStat.isFile()) return sendError(response, 404, 'Template file not found.')
    const contentType = mimeTypes[extname(target).toLowerCase()] || 'application/octet-stream'
    if (contentType.startsWith('video/')) {
      let start = 0
      let end = fileStat.size - 1
      let status = 200
      const range = request.headers.range
      if (range) {
        const match = /^bytes=(\d*)-(\d*)$/.exec(range)
        if (!match || (!match[1] && !match[2])) {
          response.writeHead(416, { 'Content-Range': `bytes */${fileStat.size}`, 'Accept-Ranges': 'bytes' })
          return response.end()
        }
        if (!match[1]) start = Math.max(0, fileStat.size - Number(match[2]))
        else start = Number(match[1])
        if (match[2] && match[1]) end = Number(match[2])
        if (start > end || start >= fileStat.size) {
          response.writeHead(416, { 'Content-Range': `bytes */${fileStat.size}`, 'Accept-Ranges': 'bytes' })
          return response.end()
        }
        end = Math.min(end, fileStat.size - 1)
        status = 206
      }
      const headers = {
        'Content-Type': contentType,
        'Content-Length': end - start + 1,
        'Accept-Ranges': 'bytes',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      }
      if (status === 206) headers['Content-Range'] = `bytes ${start}-${end}/${fileStat.size}`
      response.writeHead(status, headers)
      if (request.method === 'HEAD') return response.end()
      return createReadStream(target, { start, end }).pipe(response)
    }
    const headers = {
      'Content-Type': contentType,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'Content-Security-Policy': "sandbox allow-scripts allow-forms; default-src 'self' data: blob:; script-src 'self' 'unsafe-inline' 'unsafe-eval' data: blob:; style-src 'self' 'unsafe-inline' data:; img-src 'self' data: blob:; font-src 'self' data: blob:; media-src 'self' data: blob:; connect-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; navigate-to 'none'",
    }
    response.writeHead(200, headers)
    if (request.method === 'HEAD') return response.end()
    if (extname(target).toLowerCase() === '.html') {
      let html = await readFile(target, 'utf8')
      html = /<\/body>/i.test(html) ? html.replace(/<\/body>/i, `${profileBridge}</body>`) : `${html}${profileBridge}`
      return response.end(html)
    }
    return createReadStream(target).pipe(response)
  } catch (error) {
    if (error?.code === 'ENOENT' || error?.code === 'ENOTDIR') return sendError(response, 404, 'Template file not found.')
    throw error
  }
}

async function serveAppFile(request, response, pathname) {
  const decodedPath = decodeURIComponent(pathname)
  const target = resolve(distRoot, `.${decodedPath}`)
  const targetRelative = relative(distRoot, target)
  const safeTarget = targetRelative.startsWith(`..${sep}`) || targetRelative === '..' ? join(distRoot, 'index.html') : target
  try {
    const fileStat = await stat(safeTarget)
    const filePath = fileStat.isDirectory() ? join(safeTarget, 'index.html') : safeTarget
    const contentStat = await stat(filePath)
    if (!contentStat.isFile()) return sendError(response, 404, 'Not found.')
    response.writeHead(200, {
      'Content-Type': mimeTypes[extname(filePath).toLowerCase()] || 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': filePath.includes(`${sep}assets${sep}`) ? 'public, max-age=31536000, immutable' : 'no-cache',
    })
    if (request.method === 'HEAD') return response.end()
    return createReadStream(filePath).pipe(response)
  } catch (error) {
    if (error?.code !== 'ENOENT' && error?.code !== 'ENOTDIR') throw error
    const fallback = join(distRoot, 'index.html')
    try {
      await stat(fallback)
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' })
      if (request.method === 'HEAD') return response.end()
      return createReadStream(fallback).pipe(response)
    } catch (fallbackError) {
      if (fallbackError?.code === 'ENOENT') return sendError(response, 404, 'Build the Portfolify app before starting the production server.')
      throw fallbackError
    }
  }
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character])
}

function setHeadMeta(html, kind, name, content) {
  const tag = `<meta ${kind}="${name}" content="${escapeHtml(content)}">`
  const expression = new RegExp(`<meta\\s+${kind}=["']${name}["'][^>]*>`, 'i')
  if (expression.test(html)) return html.replace(expression, tag)
  return html.replace(/<head(?:\s[^>]*)?>/i, (openingTag) => `${openingTag}${tag}`)
}

async function servePublicPortfolioPage(request, response, record) {
  let html
  try {
    html = await readFile(join(distRoot, 'index.html'), 'utf8')
  } catch (error) {
    if (error?.code === 'ENOENT') return sendError(response, 404, 'Build the Portfolify app before starting the production server.')
    throw error
  }
  const published = record?.status === 'PUBLISHED'
  if (published) {
    const portfolio = record.portfolio
    const title = portfolio.seoTitle || portfolio.name
    const description = portfolio.seoDescription || portfolio.bio
    const publicUrl = process.env.PORTFOLIFY_PUBLIC_URL || ''
    const canonical = `${publicUrl}/p/${encodeURIComponent(record.slug)}`
    html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(title)}</title>`)
    html = setHeadMeta(html, 'name', 'description', description)
    html = setHeadMeta(html, 'name', 'robots', 'index, follow')
    html = setHeadMeta(html, 'property', 'og:title', title)
    html = setHeadMeta(html, 'property', 'og:description', description)
    html = setHeadMeta(html, 'property', 'og:type', 'profile')
    html = setHeadMeta(html, 'property', 'og:url', canonical)
    const canonicalTag = `<link rel="canonical" href="${escapeHtml(canonical)}">`
    html = /<link\s+rel=["']canonical["']/i.test(html)
      ? html.replace(/<link\s+rel=["']canonical["'][^>]*>/i, canonicalTag)
      : html.replace(/<\/head>/i, `${canonicalTag}</head>`)
  } else {
    html = html.replace(/<title>[\s\S]*?<\/title>/i, '<title>Portfolio unavailable - Portfolify</title>')
    html = setHeadMeta(html, 'name', 'robots', 'noindex, nofollow')
  }
  response.writeHead(published ? 200 : 404, {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': published ? 'public, max-age=60' : 'no-store',
    'X-Content-Type-Options': 'nosniff',
  })
  if (request.method === 'HEAD') return response.end()
  return response.end(html)
}

await mkdir(publicRoot, { recursive: true })
await mkdir(archiveRoot, { recursive: true })

function applyCorsHeaders(request, response) {
  const origin = request.headers.origin
  if (!origin) return
  const allowed = new Set(
    [process.env.CORS_ORIGIN, process.env.PORTFOLIFY_PUBLIC_URL, 'http://localhost:5173']
      .flatMap((v) => (v || '').split(','))
      .map((v) => v.trim().replace(/\/+$/, ''))
      .filter(Boolean)
  )
  if (allowed.has(origin.replace(/\/+$/, ''))) {
    response.setHeader('Access-Control-Allow-Origin', origin)
    response.setHeader('Access-Control-Allow-Credentials', 'true')
    response.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS')
    response.setHeader('Access-Control-Allow-Headers', 'Content-Type')
    response.setHeader('Vary', 'Origin')
  }
}

const server = createServer(async (request, response) => {
  try {
    applyCorsHeaders(request, response)
    if (request.method === 'OPTIONS') {
      response.writeHead(204)
      return response.end()
    }
    const url = new URL(request.url || '/', `http://${request.headers.host || 'localhost'}`)
    if (request.method === 'GET' && url.pathname === '/auth/google') {
      const login = await auth.beginLogin(url.searchParams.get('returnTo'))
      response.writeHead(302, { Location: login.location, 'Set-Cookie': login.stateCookie, 'Cache-Control': 'no-store' })
      return response.end()
    }
    if (request.method === 'GET' && url.pathname === '/auth/callback') {
      const result = await auth.finishLogin(url, request)
      response.writeHead(302, { 'Set-Cookie': [result.cookie, result.stateCookie], Location: result.returnTo, 'Cache-Control': 'no-store' })
      return response.end()
    }
    if (request.method === 'GET' && url.pathname === '/api/session') {
      return sendJson(response, 200, { session: await auth.getSession(request) })
    }
    if (request.method === 'POST' && url.pathname === '/api/logout') {
      if (!isSameOriginRequest(request, process.env.PORTFOLIFY_PUBLIC_URL)) return sendError(response, 403, 'Cross-origin sign-out is not allowed.')
      response.writeHead(200, { 'Set-Cookie': auth.clearCookie(), 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
      return response.end(JSON.stringify({ ok: true }))
    }
    if (request.method === 'GET' && url.pathname === '/api/portfolio') {
      const session = await requireUser(request, response)
      if (!session) return
      return sendJson(response, 200, await portfolios.readOwner(session.email))
    }
    if (request.method === 'GET' && url.pathname === '/api/portfolio/check-slug') {
      const session = await requireUser(request, response)
      if (!session) return
      return sendJson(response, 200, await portfolios.checkSlug(url.searchParams.get('slug'), session.email))
    }
    if (request.method === 'POST' && url.pathname.startsWith('/api/portfolio/')) {
      if (!isSameOriginRequest(request, process.env.PORTFOLIFY_PUBLIC_URL)) return sendError(response, 403, 'Cross-origin portfolio changes are not allowed.')
      const session = await requireUser(request, response)
      if (!session) return
      const body = await readJsonBody(request, 2 * 1024 * 1024)
      if (!body || typeof body !== 'object' || Array.isArray(body)) return sendError(response, 400, 'A request object is required.')
      if (url.pathname === '/api/portfolio/draft') {
        if (session.role !== 'admin' && !session.canEdit) return sendError(response, 403, 'Your editing access has expired.')
        await validateTemplateId(body.portfolio)
        return sendJson(response, 200, await portfolios.saveDraft(session.email, body.portfolio))
      }
      if (url.pathname === '/api/portfolio/publish') {
        if (session.role !== 'admin' && !session.canEdit) return sendError(response, 403, 'Your editing access has expired.')
        await validateTemplateId(body.portfolio)
        const result = await portfolios.publish(session.email, body.portfolio, body.slug)
        return sendJson(response, 200, result)
      }
      if (url.pathname === '/api/portfolio/slug') {
        return sendJson(response, 200, await portfolios.updateSlug(session.email, body.slug, body.confirmed))
      }
      if (url.pathname === '/api/portfolio/unpublish') {
        return sendJson(response, 200, await portfolios.unpublish(session.email))
      }
      return sendError(response, 404, 'Portfolio route not found.')
    }
    const publicPortfolioMatch = url.pathname.match(/^\/api\/public\/portfolios\/([^/]+)$/)
    if (request.method === 'GET' && publicPortfolioMatch) {
      let slug
      try {
        slug = decodeURIComponent(publicPortfolioMatch[1])
      } catch {
        return sendError(response, 400, 'Invalid portfolio address.')
      }
      const record = await portfolios.readPublic(slug)
      if (!record) return sendError(response, 404, 'Published portfolio not found.')
      return sendJson(response, 200, record)
    }
    if (request.method === 'GET' && url.pathname === '/api/templates') {
      return sendJson(response, 200, (await readManifest()).map(publicRecord))
    }
    const downloadMatch = url.pathname.match(/^\/api\/templates\/([^/]+)\/download$/)
    if (downloadMatch && request.method === 'GET') {
      const id = decodeURIComponent(downloadMatch[1])
      const record = (await readManifest()).find((template) => template.id === id)
      if (!record) return sendError(response, 404, 'Template not found.')
      const archive = await readFile(join(archiveRoot, `${id}.zip`))
      const filename = `${record.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'portfolio-template'}.zip`
      response.writeHead(200, {
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Content-Length': archive.length,
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      })
      return response.end(archive)
    }
    if (url.pathname === '/api/admin/templates') {
      if (!await requireAdmin(request, response)) return
      if (request.method === 'GET') return sendJson(response, 200, { authorized: true })
      if (request.method === 'POST') {
        if (!isSameOriginRequest(request, process.env.PORTFOLIFY_PUBLIC_URL)) return sendError(response, 403, 'Cross-origin template uploads are not allowed.')
        const result = await storeTemplate(request, url)
        if (result.error) return sendError(response, result.status, result.error)
        return sendJson(response, result.status, result.record)
      }
      return sendError(response, 405, 'Method not allowed.')
    }
    const previewVideoMatch = url.pathname.match(/^\/api\/admin\/templates\/([^/]+)\/preview-video$/)
    if (previewVideoMatch && request.method === 'POST') {
      if (!isSameOriginRequest(request, process.env.PORTFOLIFY_PUBLIC_URL)) return sendError(response, 403, 'Cross-origin template changes are not allowed.')
      if (!await requireAdmin(request, response)) return
      const id = decodeURIComponent(previewVideoMatch[1])
      if (!/^custom-[0-9a-f-]{36}$/i.test(id)) return sendError(response, 400, 'Invalid template identifier.')
      const result = await storeTemplatePreviewVideo(request, id)
      if (result.error) return sendError(response, result.status, result.error)
      return sendJson(response, result.status, result.record)
    }
    const previewImageMatch = url.pathname.match(/^\/api\/admin\/templates\/([^/]+)\/preview-image$/)
    if (previewImageMatch && request.method === 'POST') {
      if (!isSameOriginRequest(request, process.env.PORTFOLIFY_PUBLIC_URL)) return sendError(response, 403, 'Cross-origin template changes are not allowed.')
      if (!await requireAdmin(request, response)) return
      const id = decodeURIComponent(previewImageMatch[1])
      if (!/^custom-[0-9a-f-]{36}$/i.test(id)) return sendError(response, 400, 'Invalid template identifier.')
      const result = await storeTemplatePreviewImage(request, id)
      if (result.error) return sendError(response, result.status, result.error)
      return sendJson(response, result.status, result.record)
    }
    const deleteMatch = url.pathname.match(/^\/api\/admin\/templates\/([^/]+)$/)
    if (deleteMatch && request.method === 'DELETE') {
      if (!isSameOriginRequest(request, process.env.PORTFOLIFY_PUBLIC_URL)) return sendError(response, 403, 'Cross-origin template removal is not allowed.')
      if (!await requireAdmin(request, response)) return
      const id = decodeURIComponent(deleteMatch[1])
      if (!/^custom-[0-9a-f-]{36}$/i.test(id)) return sendError(response, 400, 'Invalid template identifier.')
      const deleted = await withManifestLock(async () => {
        const templates = await readManifest()
        const remaining = templates.filter((template) => template.id !== id)
        if (remaining.length === templates.length) return false
        await saveManifest(remaining)
        await rm(join(publicRoot, id), { recursive: true, force: true })
        await rm(join(archiveRoot, `${id}.zip`), { force: true })
        return true
      })
      if (!deleted) return sendError(response, 404, 'Template not found.')
      response.writeHead(204)
      return response.end()
    }
    const publicPageMatch = url.pathname.match(/^\/p\/([^/]+)$/)
    if (publicPageMatch && (request.method === 'GET' || request.method === 'HEAD')) {
      let slug
      try {
        slug = decodeURIComponent(publicPageMatch[1])
      } catch {
        return sendError(response, 400, 'Invalid portfolio address.')
      }
      return await servePublicPortfolioPage(request, response, await portfolios.readPublic(slug))
    }
    if (url.pathname.startsWith('/api/')) return sendError(response, 404, 'API route not found.')
    if (url.pathname.startsWith('/auth/')) return sendError(response, 404, 'Authentication route not found.')
    if (url.pathname.startsWith('/template-source/')) {
      if (request.method !== 'GET' && request.method !== 'HEAD') return sendError(response, 405, 'Method not allowed.')
      return await serveAdminSource(request, response, url.pathname)
    }
    if (url.pathname.startsWith('/template-user/')) {
      if (request.method !== 'GET' && request.method !== 'HEAD') return sendError(response, 405, 'Method not allowed.')
      return await serveTemplateFile(request, response, url.pathname)
    }
    if (request.method === 'GET' || request.method === 'HEAD') return await serveAppFile(request, response, url.pathname)
    return sendError(response, 405, 'Method not allowed.')
  } catch (error) {
    const status = Number.isInteger(error?.status) ? error.status : 500
    if (status >= 500) console.error('Portfolify template service error:', error)
    if (!response.headersSent) sendError(response, status, status === 500 ? 'The template service encountered an internal error.' : error.message)
    else response.destroy(error)
  }
})

initDatabase()
  .then((dbPool) => {
    if (dbPool) console.log('[db] Connected to PostgreSQL and verified schema migrations.')
    else console.log('[db] DATABASE_URL not set; using local JSON file storage.')
    server.listen(port, () => {
      console.log(`Portfolify template service listening on http://localhost:${port}`)
      if (!process.env.PORTFOLIFY_ADMIN_EMAILS) console.warn('Set PORTFOLIFY_ADMIN_EMAILS to enable administrator features.')
    })
  })
  .catch((error) => {
    console.error('[db] Failed to initialize PostgreSQL database:', error.message)
    process.exit(1)
  })
