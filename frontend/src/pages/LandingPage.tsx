import { ArrowRight, Check, Edit3, Globe2, LayoutGrid } from 'lucide-react'
import { useState } from 'react'
import { templates } from '../data'
import { SiteHeader, Footer } from '../components/SiteChrome'
import { TemplateArtwork } from '../components/TemplateArtwork'
import { usePortfolio } from '../store'
import type { TemplateId } from '../types'

export default function LandingPage() {
  const { portfolio, updatePortfolio } = usePortfolio()
  const [activeTemplate, setActiveTemplate] = useState<TemplateId>('atelier')
  const featured = templates.slice(0, 3)

  function chooseTemplate(id: TemplateId) {
    setActiveTemplate(id)
  }

  return (
    <div className="public-page">
      <SiteHeader />
      <main>
        <section className="hero-section manga-halftone">
          <div className="page-container hero-grid">
            <div className="hero-copy">
              <span className="eyebrow"><i /> OVERLEAF-INSPIRED PORTFOLIO STUDIO</span>
              <h1>Your Story.<br />Your Code.<br /><span>Your Portfolio.</span></h1>
              <p>Author your career narrative in a structured Overleaf-style outline, customize typography and layout tokens in real time, and publish an independent personal website with zero CSS wrestling.</p>
              <div className="hero-actions">
                <a className="button button-primary button-large" href="/editor">Build Your Portfolio <ArrowRight size={17} /></a>
                <a className="button button-secondary button-large" href="/templates">Explore Templates</a>
              </div>
              <div className="hero-stats">
                <div><b>6+ Styles</b><span>Independent themes</span></div>
                <div><b>Live Sync</b><span>Instant canvas compile</span></div>
                <div><b>1-Click</b><span>Custom domain SSL</span></div>
              </div>
            </div>
            <div className="hero-product">
              <div className="product-banner">
                <div><span className="live-tag">LIVE WORKSPACE</span><code>{portfolio.domain}</code></div>
                <div className="banner-template-switch" aria-label="Switch preview template">
                  {templates.slice(0, 3).map((template) => <button key={template.id} type="button" className={activeTemplate === template.id ? 'active' : ''} onClick={() => chooseTemplate(template.id)}>{template.id === 'atelier' ? 'Atelier' : template.id === 'kinetix' ? 'Kinetix' : 'Monograph'}</button>)}
                </div>
              </div>
              <div className="product-demo">
                <div className="demo-outline">
                  <div className="demo-label"><span>Content Outline</span><span className="synced"><Check size={12} /> Synced</span></div>
                  <label className="demo-field"><span>profile.name</span><input aria-label="Profile name demo" value={portfolio.name} onChange={(event) => updatePortfolio({ name: event.target.value })} /></label>
                  <label className="demo-field"><span>profile.headline</span><input aria-label="Profile headline demo" value={portfolio.headline} onChange={(event) => updatePortfolio({ headline: event.target.value })} /></label>
                  <div className="demo-sections"><span>sections[]</span><b>01. Selected Systems <Check size={13} /></b><div>02. Publications <Check size={13} /></div></div>
                </div>
                <div className="demo-preview">
                  <TemplateArtwork template={templates.find((template) => template.id === activeTemplate)!} />
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="page-container how-section">
          <div className="section-intro">
            <span className="section-kicker">01 // HOW IT WORKS</span>
            <h2>Structured like Overleaf.<br />Visual like Framer.</h2>
            <p>Keep your career data clean and portable while Portfolify renders your live site across completely independent visual templates.</p>
          </div>
          <div className="steps-grid">
            {[
              { icon: <LayoutGrid />, step: 'STEP 01', title: 'Pick a distinct template', body: 'Choose from minimal, editorial, futuristic, or academic layouts—each with its own independent color and font identity.' },
              { icon: <Edit3 />, step: 'STEP 02', title: 'Edit in the hybrid workspace', body: 'Navigate sections on the left, click elements directly on the live canvas, and fine-tune spacing or typography in the inspector.' },
              { icon: <Globe2 />, step: 'STEP 03', title: 'Publish to your domain', body: 'Configure SEO metadata, preview social share cards, and deploy to a custom domain with automatic SSL in one click.' },
            ].map((item) => (
              <article className="step-card" key={item.step}><div className="step-card-meta"><span>{item.icon}</span><code>{item.step}</code></div><h3>{item.title}</h3><p>{item.body}</p></article>
            ))}
          </div>
        </section>

        <section className="featured-section">
          <div className="page-container">
            <div className="featured-header"><div><span className="section-kicker">02 // FEATURED TEMPLATES</span><h2>Your portfolio, never our template clone</h2><p>While Portfolify's studio wears dark crimson ink, your published site can be warm editorial serif, stark Swiss monochrome, or dark terminal mono.</p></div><a className="button button-secondary" href="/templates">Explore Templates <ArrowRight size={16} /></a></div>
            <div className="featured-grid">{featured.map((template) => <article className="featured-card" key={template.id}><TemplateArtwork template={template} compact /><div><h3>{template.name}</h3><p>{template.description}</p></div></article>)}</div>
          </div>
        </section>

        <section className="page-container final-cta manga-halftone"><div><h2>Ready to ship a portfolio that actually feels like yours?</h2><p>Start in the hybrid editor for free. Publish to yourname.portfolify.site or connect a custom domain anytime.</p></div><a className="button button-primary button-large" href="/editor">Build Your Portfolio</a></section>
      </main>
      <Footer />
    </div>
  )
}
