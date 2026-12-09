import { readdir, readFile } from 'node:fs/promises'
import { dirname, extname, join, posix, relative, resolve, sep } from 'node:path'
import JSZip from 'jszip'

const maxPublishBytes = 100 * 1024 * 1024
const bundledTemplatePaths = {
  'side-a': 'template-apps/side-a/index.html',
  clientstyle: 'template-apps/clientstyle/index.html',
}

const templateDefaults = {
  atelier: { bg: '#FBF8F3', fg: '#1C1917', muted: '#57534E', border: '#E7E0D5', accent: '#A9202B', font: 'Newsreader, Georgia, serif' },
  kinetix: { bg: '#0D1117', fg: '#E6EDF3', muted: '#8B949E', border: '#30363D', accent: '#58A6FF', font: 'Manrope, sans-serif' },
  monograph: { bg: '#FFFFFF', fg: '#111111', muted: '#52525B', border: '#E4E4E7', accent: '#171717', font: 'Manrope, sans-serif' },
  tensor: { bg: '#0F172A', fg: '#F8FAFC', muted: '#94A3B8', border: '#1E293B', accent: '#34D399', font: 'Manrope, sans-serif' },
  metric: { bg: '#F4F6F8', fg: '#111827', muted: '#667085', border: '#D1D5DB', accent: '#2563EB', font: '"Source Sans 3", sans-serif' },
  folio: { bg: '#F2F5F3', fg: '#14241B', muted: '#586B60', border: '#D5E0D9', accent: '#557565', font: 'Newsreader, Georgia, serif' },
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character])
}

function safeText(value, fallback = '', maxLength = 2000) {
  return typeof value === 'string' ? value.slice(0, maxLength) : fallback
}

function validColor(value, fallback) {
  return typeof value === 'string' && /^#[\da-f]{3,8}$/i.test(value) ? value : fallback
}

function validFont(value, fallback) {
  return typeof value === 'string' && value.length <= 120 && /^[\w\s,"'()-]+$/.test(value) ? value : fallback
}

function normalizedPortfolio(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw Object.assign(new Error('A portfolio object is required.'), { status: 400 })
  }
  const templateId = safeText(value.templateId, '', 80)
  if (!templateId) throw Object.assign(new Error('Select a portfolio template before publishing.'), { status: 400 })
  const sections = Array.isArray(value.sections) ? value.sections.slice(0, 60).map((section, index) => ({
    id: safeText(section?.id, `section-${index}`, 100),
    title: safeText(section?.title, 'Section', 120),
    body: safeText(section?.body, '', 10000),
    visible: section?.visible !== false,
  })) : []
  const defaults = templateDefaults[templateId] || templateDefaults.atelier
  const design = value.design && typeof value.design === 'object' ? value.design : {}
  const alignment = ['left', 'center', 'right'].includes(design.alignment) ? design.alignment : 'left'
  return {
    templateId,
    name: safeText(value.name, 'Your Name', 120),
    headline: safeText(value.headline, '', 240),
    location: safeText(value.location, '', 160),
    bio: safeText(value.bio, '', 3000),
    domain: safeText(value.domain, '', 253),
    seoTitle: safeText(value.seoTitle, '', 160),
    seoDescription: safeText(value.seoDescription, '', 320),
    design: {
      pageColor: validColor(design.pageColor, defaults.bg),
      pageTextColor: validColor(design.pageTextColor, defaults.fg),
      accent: validColor(design.accent, defaults.accent),
      font: validFont(design.font, defaults.font),
      headingSize: Number.isFinite(design.headingSize) ? Math.min(72, Math.max(20, design.headingSize)) : 36,
      alignment,
    },
    sections,
  }
}

function renderNativePortfolio(portfolio) {
  const defaults = templateDefaults[portfolio.templateId] || templateDefaults.atelier
  const initials = portfolio.name.split(/\s+/).filter(Boolean).map((word) => word[0]).join('. ')
  const sections = portfolio.sections.filter((section) => section.visible).map((section, index) => {
    const title = escapeHtml(section.title)
    const sectionBody = section.body.split('\n').filter(Boolean)
    const content = section.title.toLowerCase().includes('project')
      ? `<div class="portfolio-project-grid">${sectionBody.map((line, lineIndex) => {
        const [projectTitle, ...description] = line.split('—')
        return `<article class="portfolio-project"><div class="portfolio-project-art project-art-${lineIndex % 2}"></div><h3>${escapeHtml(projectTitle.trim())}</h3><p>${escapeHtml(description.join('—').trim())}</p></article>`
      }).join('')}</div>`
      : `<p class="portfolio-section-body">${escapeHtml(section.body)}</p>`
    return `<section class="portfolio-content-section"><div class="portfolio-section-heading"><h2>${title}</h2><span>${String(index + 1).padStart(2, '0')}</span></div>${content}</section>`
  }).join('')
  const colors = {
    bg: portfolio.design.pageColor || defaults.bg,
    fg: portfolio.design.pageTextColor || defaults.fg,
    muted: defaults.muted,
    border: defaults.border,
    accent: portfolio.design.accent || defaults.accent,
    font: portfolio.design.font || defaults.font,
  }
  const seoTitle = escapeHtml(portfolio.seoTitle || portfolio.name)
  const seoDescription = escapeHtml(portfolio.seoDescription || portfolio.bio)
  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: portfolio.name,
    jobTitle: portfolio.headline,
    description: portfolio.bio,
    address: portfolio.location,
  }).replace(/</g, '\\u003c')
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="${seoDescription}"><title>${seoTitle}</title><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Manrope:wght@400;500;600;700&family=Newsreader:opsz,wght@6..72,400;6..72,500;6..72,600&family=Source+Sans+3:wght@400;500;600&display=swap" rel="stylesheet"><script type="application/ld+json">${jsonLd}</script><style>
:root{--portfolio-bg:${colors.bg};--portfolio-fg:${colors.fg};--portfolio-muted:${defaults.muted};--portfolio-border:${defaults.border};--portfolio-accent:${colors.accent};--portfolio-font:${colors.font};--portfolio-heading-size:${portfolio.design.headingSize}px;--portfolio-align:${portfolio.design.alignment}}
*{box-sizing:border-box}body{margin:0;background:var(--portfolio-bg);color:var(--portfolio-fg);font-family:var(--portfolio-font)}.portfolio-canvas{width:100%;min-height:100vh;overflow:hidden;background:var(--portfolio-bg);color:var(--portfolio-fg);font-family:var(--portfolio-font)}.portfolio-nav{min-height:66px;padding:17px max(24px,calc((100vw - 1060px)/2));display:flex;align-items:center;justify-content:space-between;gap:14px;border-bottom:1px solid var(--portfolio-border);font:13px Manrope,sans-serif}.portfolio-nav>b{font-size:14px}.portfolio-nav nav{display:flex;gap:22px;color:var(--portfolio-muted);font:12px Manrope,sans-serif}.portfolio-page-content{width:min(100%,920px);margin:auto;padding:42px 32px 48px;display:flex;flex-direction:column;gap:28px}.portfolio-profile{padding:12px;text-align:var(--portfolio-align)}.portfolio-location{color:var(--portfolio-accent);font:600 10px Manrope,sans-serif;letter-spacing:1px;text-transform:uppercase}.portfolio-profile h1{margin:7px 0 5px;font:600 var(--portfolio-heading-size)/1.12 var(--portfolio-font);letter-spacing:-1px}.portfolio-profile h2{margin:0 0 9px;color:var(--portfolio-muted);font:500 16px/1.4 Manrope,sans-serif}.portfolio-profile>p{max-width:590px;margin:0;color:var(--portfolio-muted);font:15px/1.6 var(--portfolio-font)}.portfolio-profile[style*="center"]>p{margin-inline:auto}.portfolio-section-heading{display:flex;align-items:center;justify-content:space-between;padding-bottom:9px;border-bottom:1px solid var(--portfolio-border)}.portfolio-section-heading h2{margin:0;font:600 18px/1.35 var(--portfolio-font)}.portfolio-section-heading span{color:var(--portfolio-muted);font:11px "DM Mono",monospace}.portfolio-section-body{margin:12px 0 0;color:var(--portfolio-muted);font:14px/1.65 var(--portfolio-font);white-space:pre-line}.portfolio-project-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin-top:13px}.portfolio-project{overflow:hidden;border:1px solid var(--portfolio-border);border-radius:4px}.portfolio-project-art{height:150px;background:linear-gradient(145deg,color-mix(in srgb,var(--portfolio-accent) 40%,var(--portfolio-bg)),var(--portfolio-bg) 58%,color-mix(in srgb,var(--portfolio-fg) 12%,var(--portfolio-bg)))}.project-art-1{background-image:radial-gradient(ellipse at 70% 40%,color-mix(in srgb,var(--portfolio-accent) 32%,transparent),transparent 60%),linear-gradient(130deg,var(--portfolio-bg),color-mix(in srgb,var(--portfolio-fg) 12%,var(--portfolio-bg)))}.portfolio-project h3{margin:12px 14px 4px;font:600 14px/1.3 Manrope,sans-serif}.portfolio-project p{margin:0 14px 14px;color:var(--portfolio-muted);font:13px/1.5 Manrope,sans-serif}.portfolio-footer{padding:15px max(24px,calc((100vw - 1060px)/2));display:flex;justify-content:space-between;border-top:1px solid var(--portfolio-border);color:var(--portfolio-muted);font:10px "DM Mono",monospace}
@media(max-width:600px){.portfolio-nav{padding:14px 18px}.portfolio-nav nav{gap:10px;font-size:10px}.portfolio-page-content{padding:28px 16px 36px;gap:22px}.portfolio-profile h1{font-size:min(var(--portfolio-heading-size),36px)}.portfolio-project-grid{grid-template-columns:1fr}.portfolio-project-art{height:125px}.portfolio-footer{padding:13px 18px;gap:10px;flex-wrap:wrap}}
</style></head><body><article class="portfolio-canvas tpl-${escapeHtml(portfolio.templateId)}"><header class="portfolio-nav"><b>${escapeHtml(initials)}.</b><nav><span>About</span><span>Projects</span><span>Experience</span><span>Contact</span></nav></header><main class="portfolio-page-content"><section class="portfolio-profile"><span class="portfolio-location">${escapeHtml(portfolio.location)}</span><h1>${escapeHtml(portfolio.name)}</h1><h2>${escapeHtml(portfolio.headline)}</h2><p>${escapeHtml(portfolio.bio)}</p></section>${sections || '<p class="portfolio-section-body">Your visible sections will appear here.</p>'}</main><footer class="portfolio-footer"><span>${escapeHtml(portfolio.name)}</span><span>${escapeHtml(portfolio.domain)}</span></footer></article></body></html>`
}

function templateProfileScript(portfolio) {
  const profile = JSON.stringify({
    name: portfolio.name,
    headline: portfolio.headline,
    location: portfolio.location,
    bio: portfolio.bio,
    sections: portfolio.sections,
  }).replace(/</g, '\\u003c')
  return `<script>window.__portfolifyProfile=${profile};</script>`
}

function staticProfileBridgeScript() {
  return `<script>(()=>{const replace=value=>String(value).replace(/\\{\\{\\s*profile\\.(name|headline|location|bio)\\s*\\}\\}/g,(_,key)=>String(window.__portfolifyProfile?.[key]??''));const apply=()=>{const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let node;while((node=walker.nextNode())){if(!node.parentElement?.closest('script,style')){const next=replace(node.nodeValue??'');if(next!==node.nodeValue)node.nodeValue=next}}for(const element of document.body.querySelectorAll('*'))for(const attr of [...element.attributes]){const next=replace(attr.value);if(next!==attr.value)element.setAttribute(attr.name,next)}};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',apply,{once:true});else apply();new MutationObserver(apply).observe(document.documentElement,{subtree:true,childList:true,characterData:true})})();</script>`
}

function insertInHead(html, snippet) {
  if (/<head(?:\s[^>]*)?>/i.test(html)) return html.replace(/<head(?:\s[^>]*)?>/i, (openingTag) => `${openingTag}${snippet}`)
  return `${snippet}${html}`
}

function resolveBundlePath(candidate, parentPath = '') {
  if (!candidate || candidate.startsWith('data:') || candidate.startsWith('http:') || candidate.startsWith('https:') || candidate.startsWith('//')) return null
  const normalized = candidate.startsWith('/')
    ? candidate.slice(1)
    : posix.normalize(posix.join(parentPath ? posix.dirname(parentPath) : '', candidate))
  const cleanPath = normalized.replace(/\\/g, '/')
  return cleanPath.startsWith('assets/') && !cleanPath.split('/').includes('..') ? cleanPath : null
}

async function collectBundleAssets(distRoot, html) {
  const pending = []
  for (const match of html.matchAll(/(?:src|href)=["']([^"']+)["']/gi)) {
    const path = resolveBundlePath(match[1])
    if (path) pending.push(path)
  }
  const assets = new Map()
  while (pending.length) {
    const assetPath = pending.pop()
    if (assets.has(assetPath)) continue
    const absolutePath = resolve(distRoot, ...assetPath.split('/'))
    const relativePath = relative(distRoot, absolutePath)
    if (relativePath.startsWith(`..${sep}`) || relativePath === '..') throw new Error('Template bundle references an unsafe asset path.')
    let contents
    try {
      contents = await readFile(absolutePath)
    } catch (error) {
      if (error?.code === 'ENOENT') throw new Error(`The selected template build is missing ${assetPath}.`)
      throw error
    }
    assets.set(assetPath, contents)
    const extension = extname(assetPath).toLowerCase()
    const source = contents.toString('utf8')
    if (extension === '.js' || extension === '.mjs') {
      for (const match of source.matchAll(/(?:from\s*|import\s*\()(["'])([^"']+)\1/g)) {
        const path = resolveBundlePath(match[2], assetPath)
        if (path) pending.push(path)
      }
      for (const match of source.matchAll(/(?:new URL\(\s*|["'])(\.{1,2}\/[^"')]+\.(?:css|svg|png|jpe?g|webp|woff2?|ttf|mp3|ogg|wasm|json))["']/gi)) {
        const path = resolveBundlePath(match[1], assetPath)
        if (path) pending.push(path)
      }
    } else if (extension === '.css') {
      for (const match of source.matchAll(/url\(\s*["']?([^)"']+)["']?\s*\)/gi)) {
        const path = resolveBundlePath(match[1], assetPath)
        if (path) pending.push(path)
      }
      for (const match of source.matchAll(/@import\s+["']([^"']+)["']/gi)) {
        const path = resolveBundlePath(match[1], assetPath)
        if (path) pending.push(path)
      }
    }
  }
  return assets
}

async function collectUploadedTemplateFiles(publicRoot, record) {
  const templateRoot = resolve(publicRoot, record.id)
  const entryFile = resolve(templateRoot, ...record.entryPath.split('/'))
  const entryRelative = relative(templateRoot, entryFile)
  if (entryRelative.startsWith(`..${sep}`) || entryRelative === '..') throw new Error('Imported template entry path is invalid.')
  const siteRoot = dirname(entryFile)
  const result = new Map()

  async function visit(directory) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const absolutePath = join(directory, entry.name)
      if (entry.isSymbolicLink()) continue
      if (entry.isDirectory()) {
        await visit(absolutePath)
      } else if (entry.isFile()) {
        const outputPath = relative(siteRoot, absolutePath).split(sep).join('/')
        if (!outputPath || outputPath.split('/').includes('..')) throw new Error('Imported template contains an invalid output path.')
        const contents = await readFile(absolutePath)
        if (contents.length > maxPublishBytes) throw Object.assign(new Error('Template output exceeds the 100 MB publish limit.'), { status: 413 })
        result.set(outputPath, contents)
      }
    }
  }

  await visit(siteRoot)
  if (!result.has('index.html')) throw new Error('Imported template output does not contain index.html.')
  return result
}

async function buildSelectedTemplate(portfolio, { distRoot, publicRoot, readManifest }) {
  const bundledPath = bundledTemplatePaths[portfolio.templateId]
  if (bundledPath) {
    const html = await readFile(join(distRoot, ...bundledPath.split('/')), 'utf8')
    const assets = await collectBundleAssets(distRoot, html)
    const output = new Map(assets)
    const embeddedHtml = insertInHead(html, templateProfileScript(portfolio))
    output.set('index.html', Buffer.from(embeddedHtml))
    return output
  }

  if (portfolio.templateId.startsWith('custom-')) {
    const record = (await readManifest()).find((template) => template.id === portfolio.templateId)
    if (!record) throw Object.assign(new Error('The selected imported template is no longer available.'), { status: 404 })
    const output = await collectUploadedTemplateFiles(publicRoot, record)
    if (record.syncProfile === true) {
      const html = output.get('index.html').toString('utf8')
      output.set('index.html', Buffer.from(insertInHead(html, `${templateProfileScript(portfolio)}${staticProfileBridgeScript()}`)))
    }
    return output
  }

  return new Map([['index.html', Buffer.from(renderNativePortfolio(portfolio))]])
}

export async function publishPortfolio(value, { distRoot, publicRoot, readManifest }) {
  const portfolio = normalizedPortfolio(value)
  const files = await buildSelectedTemplate(portfolio, { distRoot, publicRoot, readManifest })
  if (files.size > 5000) throw Object.assign(new Error('Portfolio output contains too many files to publish.'), { status: 413 })
  let totalBytes = 0
  for (const contents of files.values()) {
    totalBytes += contents.length
    if (totalBytes > maxPublishBytes) throw Object.assign(new Error('Portfolio output exceeds the 100 MB publish limit.'), { status: 413 })
  }

  const token = process.env.PORTFOLIFY_NETLIFY_TOKEN
  const siteId = process.env.PORTFOLIFY_NETLIFY_SITE_ID
  if (!token || !siteId) throw Object.assign(new Error('Netlify publishing is not configured on this server.'), { status: 503 })

  const archive = new JSZip()
  for (const [filePath, contents] of files) archive.file(filePath, contents)
  const archiveBuffer = await archive.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE', compressionOptions: { level: 6 } })
  const endpoint = `https://api.netlify.com/api/v1/sites/${encodeURIComponent(siteId)}/deploys`
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/zip' },
    body: archiveBuffer,
  })
  const responseText = await response.text()
  let deploy
  try {
    deploy = responseText ? JSON.parse(responseText) : {}
  } catch {
    deploy = {}
  }
  if (!response.ok) {
    const message = typeof deploy.message === 'string' ? deploy.message : `Netlify rejected the deployment (${response.status}).`
    throw Object.assign(new Error(message), { status: 502 })
  }
  if (!deploy.id) throw Object.assign(new Error('Netlify accepted the request but did not return a deployment ID.'), { status: 502 })

  let state = deploy.state
  for (let attempt = 0; state !== 'ready' && state !== 'error' && attempt < 30; attempt += 1) {
    await new Promise((resolvePromise) => setTimeout(resolvePromise, 2000))
    const statusResponse = await fetch(`https://api.netlify.com/api/v1/deploys/${encodeURIComponent(deploy.id)}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (!statusResponse.ok) throw Object.assign(new Error(`Could not check the Netlify deployment status (${statusResponse.status}).`), { status: 502 })
    deploy = await statusResponse.json()
    state = deploy.state
  }
  if (state === 'error') {
    throw Object.assign(new Error(typeof deploy.error_message === 'string' ? deploy.error_message : 'Netlify could not finish the deployment.'), { status: 502 })
  }
  if (state !== 'ready') throw Object.assign(new Error('Netlify is still processing the deployment. Check the Netlify dashboard before retrying.'), { status: 504 })

  let siteUrl = [deploy.ssl_url, deploy.deploy_ssl_url, deploy.url].find((candidate) => typeof candidate === 'string' && candidate.startsWith('http'))
  if (!siteUrl) {
    const siteResponse = await fetch(`https://api.netlify.com/api/v1/sites/${encodeURIComponent(siteId)}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (siteResponse.ok) {
      const site = await siteResponse.json()
      siteUrl = [site.ssl_url, site.url].find((candidate) => typeof candidate === 'string' && candidate.startsWith('http'))
    }
  }
  if (!siteUrl) throw Object.assign(new Error('Netlify deployment completed, but its public URL was unavailable.'), { status: 502 })
  return { deploymentId: deploy.id, siteUrl, state }
}
