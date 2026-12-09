import { useEffect, useState } from 'react'
import PortfolioCanvas from '../components/PortfolioCanvas'
import TemplatePreview from '../templates/TemplatePreview'
import { useTemplateCatalog } from '../templates/templateCatalog'
import { getPublicPortfolio } from '../templates/publishApi'
import type { PortfolioState } from '../types'

type PublicPortfolio = {
  slug: string
  portfolio: PortfolioState
}

function setMeta(name: string, content: string, property = false) {
  const selector = property ? `meta[property="${name}"]` : `meta[name="${name}"]`
  let element = document.head.querySelector<HTMLMetaElement>(selector)
  if (!element) {
    element = document.createElement('meta')
    if (property) element.setAttribute('property', name)
    else element.name = name
    document.head.appendChild(element)
  }
  element.content = content
}

export default function PublicPortfolioPage({ slug }: { slug: string }) {
  const [published, setPublished] = useState<PublicPortfolio | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const { templates, loading: templatesLoading } = useTemplateCatalog()

  useEffect(() => {
    let active = true
    setPublished(null)
    setError('')
    setLoading(true)
    void getPublicPortfolio(slug).then((record) => {
      if (!active || !record.portfolio) return
      setPublished({ slug: record.slug, portfolio: record.portfolio })
      setLoading(false)
    }).catch((reason: unknown) => {
      if (!active) return
      setError(reason instanceof Error ? reason.message : 'Could not load this portfolio.')
      setLoading(false)
    })
    return () => { active = false }
  }, [slug])

  useEffect(() => {
    if (!published) {
      setMeta('robots', 'noindex, nofollow')
      return
    }
    const { portfolio } = published
    const title = portfolio.seoTitle || portfolio.name
    const description = portfolio.seoDescription || portfolio.bio
    document.title = title
    setMeta('description', description)
    setMeta('robots', 'index, follow')
    setMeta('og:title', title, true)
    setMeta('og:description', description, true)
    setMeta('og:type', 'profile', true)
    setMeta('og:url', `${window.location.origin}/p/${published.slug}`, true)
  }, [published])

  const template = published && templates.find((item) => item.id === published.portfolio.templateId)
  const portfolio = published ? {
    ...published.portfolio,
    domain: `${window.location.host}/p/${published.slug}`,
  } : null

  return (
    <main className="published-portfolio-page">
      {loading || (published && templatesLoading) ? <p className="published-portfolio-message">Loading portfolio…</p> : error || !published || !portfolio ? (
        <section className="published-portfolio-message" role="status">
          <span className="section-kicker">PORTFOLIO UNAVAILABLE</span>
          <h1>This portfolio isn’t available.</h1>
          <p>{error.includes('not found') ? 'It may have been unpublished or the address may be incorrect.' : 'Please try again later.'}</p>
          <a href="/">Portfolify</a>
        </section>
      ) : !template ? (
        <section className="published-portfolio-message" role="status">
          <span className="section-kicker">TEMPLATE UNAVAILABLE</span>
          <h1>This portfolio can’t be displayed right now.</h1>
          <p>The selected template is no longer available.</p>
        </section>
      ) : template.previewUrl ? (
        <div className="published-portfolio-frame">
          <TemplatePreview portfolio={portfolio} template={template} syncProfile={template.syncProfile} className="published-template-frame" />
        </div>
      ) : (
        <PortfolioCanvas portfolio={portfolio} preview />
      )}
    </main>
  )
}
