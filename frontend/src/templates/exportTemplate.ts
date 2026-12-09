import JSZip from 'jszip'
import { getTemplateRegistryEntry } from './templateRegistry'
import { downloadCustomTemplate } from './customTemplateApi'
import type { PortfolioState, TemplateId } from '../types'

export async function downloadTemplateSource(id: TemplateId, portfolio?: PortfolioState) {
  const profile = portfolio ? {
    name: portfolio.name,
    headline: portfolio.headline,
    location: portfolio.location,
    bio: portfolio.bio,
    sections: portfolio.sections,
    design: portfolio.design,
  } : null

  if (id.startsWith('custom-')) {
    const { blob: source, filename } = await downloadCustomTemplate(id)
    const zip = await JSZip.loadAsync(source)
    if (profile) {
      zip.file('portfolify-profile.json', JSON.stringify(profile, null, 2))
      zip.file('PORTFOLIFY-EXPORT.md', 'This archive is the uploaded static template. Your current portfolio content and design are in portfolify-profile.json.\n\nPortfolify replaces {{profile.name}}, {{profile.headline}}, {{profile.location}}, {{profile.bio}}, and nested section placeholders such as {{profile.sections.0.title}}. Templates can use CSS variables --portfolify-accent, --portfolify-page-bg, --portfolify-page-fg, --portfolify-font, --portfolify-heading-size, and --portfolify-alignment.\n')
    }
    const blob = await zip.generateAsync({ type: 'blob' })
    triggerDownload(blob, filename)
    return
  }

  const entry = getTemplateRegistryEntry(id)
  if (!entry?.sourceId) throw new Error('This template does not provide an independent source export.')

  const zip = new JSZip()
  const folder = zip.folder(entry.sourceId)
  if (!folder) throw new Error('Could not create the export archive.')

  await Promise.all(entry.exportFiles.map(async (file) => {
    const response = await fetch(`/template-source/${entry.sourceId}/${file}`, { credentials: 'same-origin' })
    if (!response.ok) {
      if (response.status === 401 || response.status === 403) throw new Error('Sign in with an administrator Google account to download template source.')
      throw new Error(`Missing source file: ${file}`)
    }
    folder.file(file, await response.text())
  }))

  if (profile) {
    folder.file('portfolify-profile.json', JSON.stringify(profile, null, 2))
    folder.file('PORTFOLIFY-EXPORT.md', 'The current portfolio content and design are saved in portfolify-profile.json and embedded in index.html as window.__portfolifyProfile. The included data adapter reads that profile at startup.\n')
    const index = folder.file('index.html')
    if (!index) throw new Error('The template source archive is missing index.html.')
    const html = await index.async('string')
    const serializedProfile = JSON.stringify(profile).replace(/</g, '\\u003c')
    const profileScript = `<script>window.__portfolifyProfile=${serializedProfile};window.__portfolifyDesign=window.__portfolifyProfile.design;</script>`
    const updatedHtml = /<head(?:\s[^>]*)?>/i.test(html)
      ? html.replace(/<head(?:\s[^>]*)?>/i, (openingTag) => `${openingTag}${profileScript}`)
      : `${profileScript}${html}`
    folder.file('index.html', updatedHtml)
  }

  const updatedBlob = await zip.generateAsync({ type: 'blob' })
  triggerDownload(updatedBlob, `${entry.sourceId}-portfolio.zip`)
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
