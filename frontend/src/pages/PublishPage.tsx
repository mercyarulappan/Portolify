import { useEffect, useState } from 'react'
import { Check, Copy, Download, ExternalLink, Globe2, LockKeyhole, Rocket } from 'lucide-react'
import { useAuth } from '../auth'
import { SiteHeader } from '../components/SiteChrome'
import { usePortfolio } from '../store'
import { downloadTemplateSource } from '../templates/exportTemplate'
import { changePortfolioSlug, checkPortfolioSlug, getPortfolioRecord, publishPortfolio, unpublishPortfolio, type PortfolioRecord } from '../templates/publishApi'
import { getTemplate } from '../data'
import { useTemplateCatalog } from '../templates/templateCatalog'

function suggestedSlug(value: string) {
  return value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/\s+/g, '-').replace(/[^a-z0-9-]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '')
}

export default function PublishPage() {
  const { portfolio, updatePortfolio, saveNow } = usePortfolio()
  const { session, signIn } = useAuth()
  const { templates } = useTemplateCatalog()
  const [record, setRecord] = useState<PortfolioRecord | null>(null)
  const [slug, setSlug] = useState(portfolio.slug || suggestedSlug(portfolio.name))
  const [slugAvailable, setSlugAvailable] = useState<boolean | null>(null)
  const [slugCheckError, setSlugCheckError] = useState(false)
  const [copied, setCopied] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [message, setMessage] = useState('')
  const [messageError, setMessageError] = useState(false)
  const [exportMessage, setExportMessage] = useState('')
  const [loadingRecord, setLoadingRecord] = useState(Boolean(session))
  const template = templates.find((item) => item.id === portfolio.templateId) ?? getTemplate(portfolio.templateId)
  const canPublish = Boolean(session && (session.role === 'admin' || session.canEdit))
  const portfolioUrl = record?.status === 'PUBLISHED' ? `${window.location.origin}/p/${record.slug}` : ''

  useEffect(() => {
    if (!session) {
      setLoadingRecord(false)
      setRecord(null)
      return
    }
    let active = true
    setLoadingRecord(true)
    void getPortfolioRecord().then((result) => {
      if (!active) return
      setRecord(result)
      if (result) setSlug(result.slug)
      setLoadingRecord(false)
    }).catch((error: unknown) => {
      if (!active) return
      setMessage(error instanceof Error ? error.message : 'Could not load publishing status.')
      setMessageError(true)
      setLoadingRecord(false)
    })
    return () => { active = false }
  }, [session])

  useEffect(() => {
    if (!session || !slug.trim()) {
      setSlugAvailable(null)
      return
    }
    let active = true
    const timeout = window.setTimeout(() => {
      void checkPortfolioSlug(slug).then((result) => {
        if (active) {
          setSlug(result.slug)
          setSlugAvailable(result.available)
          setSlugCheckError(false)
        }
      }).catch(() => {
        if (active) {
          setSlugAvailable(null)
          setSlugCheckError(true)
        }
      })
    }, 250)
    return () => {
      active = false
      window.clearTimeout(timeout)
    }
  }, [session, slug])

  async function copyAddress() {
    if (!portfolioUrl) return
    try {
      await navigator.clipboard.writeText(portfolioUrl)
      setCopied(true)
      setMessage('')
      setMessageError(false)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setMessage('Could not access the clipboard. Select and copy the address instead.')
      setMessageError(true)
    }
  }

  async function saveAddress() {
    if (!record) return
    try {
      const normalized = await checkPortfolioSlug(slug)
      if (!normalized.available && normalized.slug !== record.slug) {
        setSlugAvailable(false)
        setMessage('That address is already in use. Choose another one.')
        setMessageError(true)
        return
      }
      const confirmed = record.status === 'PUBLISHED' && normalized.slug !== record.slug
        ? window.confirm('Changing this address will make the old portfolio URL unavailable. Continue?')
        : true
      if (!confirmed) return
      const updated = await changePortfolioSlug(normalized.slug, confirmed)
      const next = { ...record, ...updated }
      const domain = updated.status === 'PUBLISHED' ? `${window.location.host}/p/${updated.slug}` : ''
      setRecord(next)
      setSlug(updated.slug)
      updatePortfolio({ slug: updated.slug, domain })
      saveNow({ ...portfolio, slug: updated.slug, domain })
      setMessage('Portfolio address saved.')
      setMessageError(false)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not save this address.')
      setMessageError(true)
    }
  }

  async function publish() {
    if (!canPublish) {
      setMessage('Sign in with an account that can edit portfolios to publish.')
      setMessageError(true)
      return
    }
    setPublishing(true)
    setMessage('')
    setMessageError(false)
    try {
      const normalized = await checkPortfolioSlug(slug)
      if (!normalized.available && normalized.slug !== record?.slug) {
        setSlugAvailable(false)
        throw new Error('That address is already in use. Choose another one.')
      }
      if (record?.status === 'PUBLISHED' && normalized.slug !== record.slug &&
        !window.confirm('Changing this address will make the old portfolio URL unavailable. Continue?')) return
      const result = await publishPortfolio(portfolio, normalized.slug)
      setRecord(result)
      setSlug(result.slug)
      const publicDomain = `${window.location.host}/p/${result.slug}`
      updatePortfolio({ published: true, slug: result.slug, domain: publicDomain })
      saveNow({ ...portfolio, published: true, slug: result.slug, domain: publicDomain })
      setMessage(`Your portfolio is live at ${window.location.origin}/p/${result.slug}.`)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not publish your portfolio.')
      setMessageError(true)
    } finally {
      setPublishing(false)
    }
  }

  async function unpublish() {
    setPublishing(true)
    setMessage('')
    try {
      const result = await unpublishPortfolio()
      setRecord((current) => current ? { ...current, ...result } : current)
      updatePortfolio({ published: false, domain: '' })
      saveNow({ ...portfolio, published: false, domain: '' })
      setMessage('Your portfolio is no longer publicly available.')
      setMessageError(false)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not unpublish your portfolio.')
      setMessageError(true)
    } finally {
      setPublishing(false)
    }
  }

  async function exportSource() {
    try {
      setExportMessage('Preparing source ZIP...')
      await downloadTemplateSource(portfolio.templateId, portfolio)
      setExportMessage('Source ZIP downloaded.')
    } catch (error) {
      setExportMessage(error instanceof Error ? error.message : 'Could not prepare source ZIP.')
    }
  }

  const isPublished = record?.status === 'PUBLISHED'
  const profileReady = Boolean(portfolio.name.trim() && portfolio.headline.trim())
  const displayAddress = portfolioUrl || `${window.location.origin}/p/${slug || 'your-name'}`

  return (
    <div className="public-page">
      <SiteHeader active="/publish" />
      <main className="page-container publish-main">
        <div className="publish-heading"><div><span className="section-kicker">GO LIVE</span><h1>Publish your portfolio</h1><p>Your portfolio gets its own public page, separate from everyone else’s.</p></div><span className={`publish-status ${isPublished ? 'is-live' : ''}`}><i />{loadingRecord ? 'Loading' : isPublished ? 'Published' : record?.status === 'UNPUBLISHED' ? 'Unpublished' : 'Draft'}</span></div>
        <div className="publish-grid">
          <div className="publish-settings">
            <section className="publish-card">
              <div className="publish-card-heading"><span className="publish-icon"><Globe2 size={18} /></span><div><h2>Your portfolio address</h2><p>Choose a unique, shareable address on this Portfolify site.</p></div></div>
              <label className="publish-label" htmlFor="portfolio-slug">Public URL<div className="domain-field"><span>{window.location.origin}/p/</span><input id="portfolio-slug" value={slug} onChange={(event) => { setSlug(event.target.value); setSlugAvailable(null) }} aria-describedby="slug-help" maxLength={60} /><span className="domain-suffix">↗</span></div></label>
              <small id="slug-help" className={`slug-help ${slugAvailable === false || slugCheckError ? 'message-error' : ''}`}>{slugAvailable === false ? 'This address is already in use.' : slugAvailable ? 'This address is available.' : slugCheckError ? 'Could not verify the address. Check your connection.' : 'Letters, numbers, and hyphens. Spaces become hyphens.'}</small>
              {record && slug !== record.slug && <button className="button button-secondary publish-action" type="button" onClick={() => void saveAddress()}>Save address</button>}
              <button className="text-button" type="button" onClick={() => void copyAddress()} disabled={!isPublished}>{copied ? <Check size={14} /> : <Copy size={14} />}{copied ? 'Copied link' : 'Copy public link'}</button>
              <div className="ssl-note"><LockKeyhole size={15} /><span><b>Private until published</b><small>Only your published portfolio is visible to the public.</small></span></div>
            </section>
            <section className="publish-card">
              <div className="publish-card-heading"><span className="publish-icon"><span className="material-symbol">search</span></span><div><h2>Search preview</h2><p>Choose what people see in search results.</p></div></div>
              <label className="publish-label">Page title<input className="form-input" value={portfolio.seoTitle} onChange={(event) => updatePortfolio({ seoTitle: event.target.value })} readOnly={!canPublish} maxLength={160} /></label>
              <label className="publish-label">Description<textarea className="form-input" rows={3} value={portfolio.seoDescription} onChange={(event) => updatePortfolio({ seoDescription: event.target.value })} readOnly={!canPublish} maxLength={320} /></label>
            </section>
            <section className="publish-checklist"><h2>Ready to publish?</h2><div>{profileReady && <Check size={15} />}{profileReady ? 'Your profile has a name and headline' : 'Add a name and headline'}</div><div><Check size={15} />A portfolio template is selected</div><div>{slugAvailable && <Check size={15} />}{slugAvailable ? 'Your portfolio address is available' : 'Verify your portfolio address before publishing'}</div></section>
          </div>
          <aside className="publish-preview-column"><div className="preview-label"><span>SEARCH RESULT PREVIEW</span><code>Google Search</code></div><article className="search-result"><div className="search-result-domain"><span className="result-favicon">P</span><div><span>Portfolify</span><small>{displayAddress}</small></div><ExternalLink size={14} /></div><h3>{portfolio.seoTitle || 'Your portfolio'}</h3><p>{portfolio.seoDescription || 'Add a description of your work.'}</p></article><div className="publish-security"><LockKeyhole size={16} /><div><b>You own your published page</b><p>Your portfolio is saved to your account. Publishing or unpublishing only affects your own URL.</p></div></div>{(template.sourceId || template.id.startsWith('custom-')) && session?.role === 'admin' && <button className="button button-secondary publish-action" type="button" onClick={() => void exportSource()}><Download size={16} />Download template source</button>}
            {!session && <button className="button button-primary publish-action" type="button" onClick={signIn}>Sign in to publish</button>}
            {session && !canPublish && <p className="publish-message">Your account is currently read-only and cannot publish changes.</p>}
            {canPublish && <button className="button button-primary publish-action" disabled={publishing || loadingRecord} onClick={() => void publish()}><Rocket size={16} />{publishing ? 'Publishing…' : isPublished ? 'Update portfolio' : 'Publish portfolio'}</button>}
            {isPublished && <button className="button button-secondary publish-action" disabled={publishing} onClick={() => void unpublish()}>Unpublish portfolio</button>}
            {isPublished && <a className="button button-secondary publish-action" href={portfolioUrl} target="_blank" rel="noreferrer">View live portfolio <ExternalLink size={14} /></a>}
            {exportMessage && <p className="publish-message" role="status">{exportMessage}</p>}{message && <p className={`publish-message ${messageError ? 'message-error' : ''}`} role="status">{message}</p>}
          </aside>
        </div>
      </main>
    </div>
  )
}
