import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import JSZip from 'jszip'
import { publishPortfolio } from './publish.mjs'

function portfolio(templateId, overrides = {}) {
  return {
    templateId,
    name: 'Avery Example',
    headline: 'Product engineer',
    location: 'Toronto',
    bio: 'Builds helpful tools.',
    domain: '',
    seoTitle: 'Avery Example',
    seoDescription: 'Selected work by Avery.',
    design: { pageColor: '#FBF8F3', pageTextColor: '#1C1917', accent: '#A9202B', font: 'Newsreader, Georgia, serif', headingSize: 36, alignment: 'left' },
    sections: [{ id: 'projects', title: 'Projects', body: 'Project One — A useful tool.', visible: true }],
    ...overrides,
  }
}

test('Netlify deployment ZIP contains only the selected app bundle and injected profile', async (context) => {
  const root = await mkdtemp(join(tmpdir(), 'portfolify-publish-'))
  const distRoot = join(root, 'dist')
  const publicRoot = join(root, 'public')
  const assetRoot = join(distRoot, 'assets')
  const envKeys = ['PORTFOLIFY_NETLIFY_TOKEN', 'PORTFOLIFY_NETLIFY_SITE_ID']
  const previousEnvironment = Object.fromEntries(envKeys.map((key) => [key, process.env[key]]))
  const originalFetch = globalThis.fetch
  let uploadedArchive
  process.env.PORTFOLIFY_NETLIFY_TOKEN = 'fake-netlify-token'
  process.env.PORTFOLIFY_NETLIFY_SITE_ID = 'fake-site-id'
  await mkdir(join(distRoot, 'template-apps', 'side-a'), { recursive: true })
  await mkdir(assetRoot, { recursive: true })
  await mkdir(publicRoot, { recursive: true })
  await writeFile(join(distRoot, 'template-apps', 'side-a', 'index.html'), '<html><head><script type="module" src="/assets/side-entry.js"></script><link rel="stylesheet" href="/assets/side.css"></head><body><div id="root"></div></body></html>')
  await writeFile(join(assetRoot, 'side-entry.js'), 'import { item } from "./chunk.js"; window.sidePortfolio = item;')
  await writeFile(join(assetRoot, 'chunk.js'), 'export const item = "side-a";')
  await writeFile(join(assetRoot, 'side.css'), '.cover { background-image: url("./cover.svg"); }')
  await writeFile(join(assetRoot, 'cover.svg'), '<svg xmlns="http://www.w3.org/2000/svg"></svg>')
  await writeFile(join(assetRoot, 'main-platform-only.js'), 'do not publish')
  globalThis.fetch = async (_input, options) => {
    assert.equal(options.method, 'POST')
    assert.equal(options.headers.Authorization, 'Bearer fake-netlify-token')
    uploadedArchive = Buffer.from(options.body)
    return new Response(JSON.stringify({ id: 'deploy-123', state: 'ready', ssl_url: 'https://shared-site.netlify.app' }), { status: 200 })
  }
  context.after(async () => {
    globalThis.fetch = originalFetch
    for (const key of envKeys) {
      if (previousEnvironment[key] === undefined) delete process.env[key]
      else process.env[key] = previousEnvironment[key]
    }
    await rm(root, { recursive: true, force: true })
  })

  const result = await publishPortfolio(portfolio('side-a'), { distRoot, publicRoot, readManifest: async () => [] })
  assert.deepEqual(result, { deploymentId: 'deploy-123', siteUrl: 'https://shared-site.netlify.app', state: 'ready' })
  const archive = await JSZip.loadAsync(uploadedArchive)
  const names = Object.keys(archive.files).filter((name) => !archive.files[name].dir)
  assert.deepEqual(names.sort(), ['assets/chunk.js', 'assets/cover.svg', 'assets/side-entry.js', 'assets/side.css', 'index.html'])
  const html = await archive.file('index.html').async('string')
  assert.ok(html.indexOf('window.__portfolifyProfile') < html.indexOf('/assets/side-entry.js'))
  assert.match(html, /"name":"Avery Example"/)
  assert.equal(await readFile(join(assetRoot, 'main-platform-only.js'), 'utf8'), 'do not publish')
})

test('native portfolio output escapes user content and emits a standalone page', async (context) => {
  const root = await mkdtemp(join(tmpdir(), 'portfolify-native-publish-'))
  const envKeys = ['PORTFOLIFY_NETLIFY_TOKEN', 'PORTFOLIFY_NETLIFY_SITE_ID']
  const previousEnvironment = Object.fromEntries(envKeys.map((key) => [key, process.env[key]]))
  const originalFetch = globalThis.fetch
  let uploadedArchive
  process.env.PORTFOLIFY_NETLIFY_TOKEN = 'fake-netlify-token'
  process.env.PORTFOLIFY_NETLIFY_SITE_ID = 'fake-site-id'
  globalThis.fetch = async (_input, options) => {
    uploadedArchive = Buffer.from(options.body)
    return new Response(JSON.stringify({ id: 'deploy-native', state: 'ready', ssl_url: 'https://shared-site.netlify.app' }), { status: 200 })
  }
  context.after(async () => {
    globalThis.fetch = originalFetch
    for (const key of envKeys) {
      if (previousEnvironment[key] === undefined) delete process.env[key]
      else process.env[key] = previousEnvironment[key]
    }
    await rm(root, { recursive: true, force: true })
  })

  await publishPortfolio(portfolio('atelier', {
    name: '<img src=x onerror=alert(1)>',
    sections: [{ id: 'about', title: 'About', body: '<script>unsafe</script>', visible: true }],
  }), { distRoot: root, publicRoot: root, readManifest: async () => [] })
  const archive = await JSZip.loadAsync(uploadedArchive)
  assert.deepEqual(Object.keys(archive.files).filter((name) => !archive.files[name].dir), ['index.html'])
  const html = await archive.file('index.html').async('string')
  assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/)
  assert.match(html, /&lt;script&gt;unsafe&lt;\/script&gt;/)
})

test('imported static templates publish their own files and opt-in profile data', async (context) => {
  const root = await mkdtemp(join(tmpdir(), 'portfolify-imported-publish-'))
  const publicRoot = join(root, 'public')
  const templateId = 'custom-12345678-1234-1234-1234-123456789abc'
  const siteRoot = join(publicRoot, templateId, 'build')
  const envKeys = ['PORTFOLIFY_NETLIFY_TOKEN', 'PORTFOLIFY_NETLIFY_SITE_ID']
  const previousEnvironment = Object.fromEntries(envKeys.map((key) => [key, process.env[key]]))
  const originalFetch = globalThis.fetch
  let uploadedArchive
  process.env.PORTFOLIFY_NETLIFY_TOKEN = 'fake-netlify-token'
  process.env.PORTFOLIFY_NETLIFY_SITE_ID = 'fake-site-id'
  await mkdir(join(siteRoot, 'assets'), { recursive: true })
  await writeFile(join(siteRoot, 'index.html'), '<html><head><title>Imported</title><script src="assets/site.js"></script></head><body><h1>{{profile.name}}</h1></body></html>')
  await writeFile(join(siteRoot, 'assets', 'site.js'), 'window.importedTemplate = true;')
  globalThis.fetch = async (_input, options) => {
    uploadedArchive = Buffer.from(options.body)
    return new Response(JSON.stringify({ id: 'deploy-imported', state: 'ready', ssl_url: 'https://shared-site.netlify.app' }), { status: 200 })
  }
  context.after(async () => {
    globalThis.fetch = originalFetch
    for (const key of envKeys) {
      if (previousEnvironment[key] === undefined) delete process.env[key]
      else process.env[key] = previousEnvironment[key]
    }
    await rm(root, { recursive: true, force: true })
  })

  await publishPortfolio(portfolio(templateId), {
    distRoot: root,
    publicRoot,
    readManifest: async () => [{
      id: templateId,
      entryPath: 'build/index.html',
      syncProfile: true,
    }],
  })
  const archive = await JSZip.loadAsync(uploadedArchive)
  assert.deepEqual(Object.keys(archive.files).filter((name) => !archive.files[name].dir).sort(), ['assets/site.js', 'index.html'])
  const html = await archive.file('index.html').async('string')
  assert.ok(html.indexOf('window.__portfolifyProfile') < html.indexOf('<script src="assets/site.js">'))
  assert.ok(html.includes('profile\\.(name|headline'))
  assert.match(html, /"name":"Avery Example"/)
})
