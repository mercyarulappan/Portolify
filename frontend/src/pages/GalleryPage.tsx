import { ArrowRight, Download, Search, Video, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { SiteHeader, Footer } from '../components/SiteChrome'
import PortfolioCanvas from '../components/PortfolioCanvas'
import { TemplateArtwork } from '../components/TemplateArtwork'
import { isEditableTemplate, type Template } from '../data'
import { usePortfolio } from '../store'
import TemplatePreview from '../templates/TemplatePreview'
import { downloadTemplateSource } from '../templates/exportTemplate'
import { useTemplateCatalog } from '../templates/templateCatalog'
import type { PortfolioState, TemplateId } from '../types'

const filters = ['All', 'Developer', 'AI Engineer', 'Designer', 'Data Scientist', 'Student', 'Minimal']

function TemplatePresentation({ template, portfolio, className }: { template: Template; portfolio: PortfolioState; className: string }) {
  const hasVideo = Boolean(template.previewVideoUrl)
  const hasImages = Boolean(template.previewImageUrls && template.previewImageUrls.length > 0)
  if (hasVideo || hasImages) {
    return (
      <div className="template-media-stack">
        {hasVideo && <video className={className} src={template.previewVideoUrl} controls playsInline preload="metadata" aria-label={`${template.name} preview video`} />}
        {hasImages && (
          <div className={`portfolio-section-gallery count-${Math.min(template.previewImageUrls!.length, 5)}`}>
            {template.previewImageUrls!.slice(0, 5).map((imgUrl, idx) => (
              <figure className="portfolio-section-image-card" key={`${template.id}-preview-img-${idx}`}>
                <img src={imgUrl} alt={`${template.name} preview ${idx + 1}`} loading="lazy" />
              </figure>
            ))}
          </div>
        )}
      </div>
    )
  }
  if (template.id.startsWith('custom-')) {
    return <div className={`${className} template-video-placeholder`}><Video size={24} /><span>Admin preview media not added</span></div>
  }
  if (template.previewUrl) {
    return <TemplatePreview portfolio={portfolio} template={template} syncProfile={false} viewport="desktop" className={className} />
  }
  return <TemplateArtwork template={template} />
}

export default function GalleryPage() {
  const { portfolio, setTemplate } = usePortfolio()
  const { templates: catalogTemplates, error: catalogError } = useTemplateCatalog()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('All')
  const [sort, setSort] = useState('popular')
  const [preview, setPreview] = useState<TemplateId | null>(null)
  const [downloading, setDownloading] = useState<TemplateId | null>(null)
  const [downloadError, setDownloadError] = useState('')

  const visibleTemplates = useMemo(() => {
    const result = catalogTemplates.filter((template) => {
      const matchesFilter = filter === 'All' || template.category === filter
      const matchesQuery = `${template.name} ${template.category} ${template.label} ${template.description}`.toLowerCase().includes(query.toLowerCase())
      return matchesFilter && matchesQuery
    })
    if (sort === 'az') result.sort((a, b) => a.name.localeCompare(b.name))
    if (sort === 'newest') result.reverse()
    return result
  }, [catalogTemplates, filter, query, sort])
  const selectedTemplate = catalogTemplates.find((template) => template.id === preview)

  function useTemplate(id: TemplateId) {
    if (!isEditableTemplate(id)) return
    setTemplate(id)
    window.location.href = '/editor'
  }

  async function downloadTemplate(id: TemplateId) {
    setDownloading(id)
    setDownloadError('')
    try {
      await downloadTemplateSource(id)
    } catch (reason) {
      setDownloadError(reason instanceof Error ? reason.message : 'Could not download this template.')
    } finally {
      setDownloading(null)
    }
  }

  return (
    <div className="public-page">
      <SiteHeader active="/templates" />
      <main className="page-container gallery-main">
        <section className="gallery-intro manga-halftone">
          <div className="gallery-intro-top">
            <div><span className="section-kicker">TEMPLATE ARCHIVE // {catalogTemplates.length} AVAILABLE STYLES</span><h1>Choose your portfolio identity</h1><p>Every template carries an independent visual system—minimal, editorial, modern, creative, professional, or futuristic. Switch anytime without rewriting content.</p></div>
            <div className="gallery-controls">
              <label className="search-field"><Search size={17} /><input type="search" aria-label="Search templates" placeholder="Search role or style..." value={query} onChange={(event) => setQuery(event.target.value)} /></label>
              <select aria-label="Sort templates" value={sort} onChange={(event) => setSort(event.target.value)}><option value="popular">Sort: Most Popular</option><option value="newest">Sort: Newest</option><option value="az">Sort: A–Z</option></select>
            </div>
          </div>
          <div className="gallery-filter-row"><div className="filter-list" role="group" aria-label="Filter templates by category">{filters.map((item) => <button type="button" key={item} className={filter === item ? 'filter-chip active' : 'filter-chip'} aria-pressed={filter === item} onClick={() => setFilter(item)}>{item}</button>)}</div><code>Showing {visibleTemplates.length} template{visibleTemplates.length === 1 ? '' : 's'}</code></div>
        </section>
        {catalogError && <p className="template-catalog-warning" role="status">Imported templates could not be loaded: {catalogError}</p>}
        {visibleTemplates.length ? <section className="template-grid" aria-label="Portfolio templates">{visibleTemplates.map((template) => (
          <article className="template-card" key={template.id}>
            <div className="template-card-art"><TemplatePresentation template={template} portfolio={{ ...portfolio, templateId: template.id }} className={template.previewVideoUrl ? 'gallery-template-video' : 'gallery-template-preview'} /></div>
            <div className="template-card-info">
              <div className="template-title-row"><div><h2>{template.name}</h2><span>{template.category} • {template.label}</span></div>{template.badge && <span className={`template-badge ${template.badge === 'Dark' ? 'neutral' : ''}`}>{template.badge}</span>}</div>
              <p>{template.description}</p>
            </div>
            <footer>{isEditableTemplate(template.id)
              ? <button className="button button-primary" type="button" onClick={() => useTemplate(template.id)}>Use Template</button>
              : <button className="button button-primary" type="button" disabled={downloading === template.id} onClick={() => void downloadTemplate(template.id)}><Download size={15} />{downloading === template.id ? 'Preparing…' : 'Download template'}</button>}
              <button className="button button-secondary" type="button" onClick={() => setPreview(template.id)}>Preview</button></footer>
          </article>
        ))}</section> : <div className="empty-state"><Search size={24} /><h2>No templates found</h2><p>Try a different search or category.</p><button className="button button-secondary" onClick={() => { setQuery(''); setFilter('All') }}>Clear filters</button></div>}
        {downloadError && <p className="template-catalog-warning" role="alert">{downloadError}</p>}
      </main>
      <Footer />
      {selectedTemplate && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setPreview(null) }}>
        <section className="template-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <header><div><h2 id="modal-title">{selectedTemplate.name}</h2><p>{selectedTemplate.category} • {selectedTemplate.label}</p></div><button className="icon-button" aria-label="Close preview" onClick={() => setPreview(null)}><X size={18} /></button></header>
          <div className="template-modal-preview-wrap">
            {selectedTemplate.previewVideoUrl || selectedTemplate.previewUrl || selectedTemplate.id.startsWith('custom-') ? (
              <TemplatePresentation template={selectedTemplate} portfolio={{ ...portfolio, templateId: selectedTemplate.id }} className={selectedTemplate.previewVideoUrl ? 'gallery-template-modal-video' : 'gallery-template-modal-preview'} />
            ) : (
              <PortfolioCanvas portfolio={{ ...portfolio, templateId: selectedTemplate.id }} preview />
            )}
          </div>
          <div className="modal-copy"><p>{selectedTemplate.description}</p><p className="template-content-note"><strong>{isEditableTemplate(selectedTemplate.id) ? 'Customize it in the editor.' : 'Preview and download only.'}</strong> {isEditableTemplate(selectedTemplate.id) ? 'Choose this template to edit its content and design.' : 'This template will not change your editable portfolio.'}</p></div>
          <footer><button className="button button-secondary" onClick={() => setPreview(null)}>Close preview</button>{isEditableTemplate(selectedTemplate.id)
            ? <button className="button button-primary" onClick={() => useTemplate(selectedTemplate.id)}>Use this template <ArrowRight size={15} /></button>
            : <button className="button button-primary" disabled={downloading === selectedTemplate.id} onClick={() => void downloadTemplate(selectedTemplate.id)}><Download size={15} />{downloading === selectedTemplate.id ? 'Preparing…' : 'Download template'}</button>}</footer>
        </section>
      </div>}
    </div>
  )
}
