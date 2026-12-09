import { useEffect, useState } from 'react'
import { ArrowRight, Eye, FileText, Globe2, Plus, Settings2 } from 'lucide-react'
import { useAuth } from '../auth'
import { SiteHeader } from '../components/SiteChrome'
import { TemplateArtwork } from '../components/TemplateArtwork'
import { getTemplate } from '../data'
import { usePortfolio } from '../store'
import { getPortfolioRecord, type PortfolioRecord } from '../templates/publishApi'
import { useTemplateCatalog } from '../templates/templateCatalog'

export default function DashboardPage() {
  const { portfolio } = usePortfolio()
  const { session } = useAuth()
  const { templates } = useTemplateCatalog()
  const [record, setRecord] = useState<PortfolioRecord | null>(null)
  const template = templates.find((item) => item.id === portfolio.templateId) ?? getTemplate(portfolio.templateId)
  useEffect(() => {
    if (!session) {
      setRecord(null)
      return
    }
    let active = true
    void getPortfolioRecord().then((result) => {
      if (active) setRecord(result)
    }).catch((error: unknown) => {
      console.error('Could not load portfolio publishing details.', error)
    })
    return () => { active = false }
  }, [session])
  const published = record?.status === 'PUBLISHED'
  const liveUrl = published && record ? `${window.location.origin}/p/${record.slug}` : ''
  const firstName = session?.name.trim().split(/\s+/)[0] || portfolio.name.split(/\s+/)[0]

  return (
    <div className="public-page">
      <SiteHeader active="/dashboard" />
      <main className="page-container dashboard-main">
        <header className="dashboard-welcome"><div><span className="section-kicker">YOUR WORKSPACE</span><h1>Welcome, {firstName}.</h1><p>Your portfolio is taking shape. Pick up where you left off.</p></div><a className="button button-primary" href="/templates"><Plus size={16} /> New portfolio</a></header>
        <section className="dashboard-stats">
          <article><span><FileText size={17} /></span><div><b>01</b><small>Portfolio</small></div></article>
          <article><span><Eye size={17} /></span><div><b>—</b><small>Portfolio views</small></div></article>
          <article><span><Globe2 size={17} /></span><div><b>{published ? 'Live' : record?.status === 'UNPUBLISHED' ? 'Unpublished' : 'Draft'}</b><small>Publishing status</small></div></article>
        </section>
        <div className="dashboard-section-heading"><div><h2>Your portfolios</h2><p>Everything you are building, in one place.</p></div><span>1 portfolio</span></div>
        <article className="dashboard-portfolio-card">
          <div className="dashboard-art"><TemplateArtwork template={template} compact /></div>
          <div className="dashboard-card-content">
            <div className="portfolio-name-row"><div><span className={`published-badge ${published ? 'is-live' : ''}`}><i />{published ? 'Published' : record?.status === 'UNPUBLISHED' ? 'Unpublished' : 'Draft'}</span><h3>{portfolio.name}</h3></div><button type="button" className="icon-button" aria-label="Portfolio settings" onClick={() => window.location.assign('/theme')}><Settings2 size={17} /></button></div>
            <p>{portfolio.headline}</p>
            <div className="dashboard-metadata"><span>Template · {template.name}</span><span>{record ? `Last saved ${new Date(record.updatedAt).toLocaleDateString()}` : 'Saved on this device'}</span>{published && record && <span>{record.slug}</span>}</div>
            <div className="dashboard-card-actions"><a className="button button-primary" href="/editor">Open in editor <ArrowRight size={15} /></a><a className="button button-secondary" href="/publish">Publishing settings</a>{published && <a className="button button-secondary" href={liveUrl} target="_blank" rel="noreferrer">View live portfolio</a>}<a className="dashboard-inline-link" href="/theme">Customize theme</a></div>
          </div>
        </article>
        <section className="dashboard-tip"><span className="tip-mark">i</span><div><b>Keep your content portable</b><p>Try a new template anytime. Your sections, projects, and profile details stay intact.</p></div><a href="/templates">Browse templates <ArrowRight size={14} /></a></section>
      </main>
    </div>
  )
}
