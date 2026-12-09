import { getTemplate } from '../data'
import { usePortfolio } from '../store'
import type { PortfolioState } from '../types'

type Props = {
  portfolio: PortfolioState
  selectedId?: string
  onSelect?: (id: string) => void
  preview?: boolean
}

export default function PortfolioCanvas({ portfolio, selectedId, onSelect, preview = false }: Props) {
  const template = getTemplate(portfolio.templateId)
  const style = {
    '--portfolio-bg': portfolio.design.pageColor || template.background,
    '--portfolio-fg': portfolio.design.pageTextColor || template.foreground,
    '--portfolio-muted': template.muted,
    '--portfolio-border': template.border,
    '--portfolio-accent': portfolio.design.accent || template.accent,
    '--portfolio-font': portfolio.design.font || template.font,
    '--portfolio-heading-size': `${portfolio.design.headingSize}px`,
    '--portfolio-align': portfolio.design.alignment,
  } as React.CSSProperties
  const profileSelected = selectedId === 'profile'

  return (
    <article className={`portfolio-canvas tpl-${template.id} ${preview ? 'canvas-preview' : ''}`} style={style}>
      <header className="portfolio-nav">
        <b>{portfolio.name.split(' ').map((word) => word[0]).join('. ')}.</b>
        <nav><span>About</span><span>Projects</span><span>Experience</span><span>Contact</span></nav>
      </header>
      <div className="portfolio-page-content">
        <section
          className={`portfolio-profile canvas-selectable ${profileSelected ? 'canvas-selected' : ''}`}
          onClick={() => onSelect?.('profile')}
          onKeyDown={(event) => { if ((event.key === 'Enter' || event.key === ' ') && onSelect) onSelect('profile') }}
          tabIndex={onSelect ? 0 : undefined}
          aria-label="Select profile header"
        >
          <span className="portfolio-location">{portfolio.location}</span>
          <h1>{portfolio.name}</h1>
          <h2>{portfolio.headline}</h2>
          <p>{portfolio.bio}</p>
        </section>
        {portfolio.sections.filter((section) => section.visible).map((section, index) => (
          <section
            key={section.id}
            className={`portfolio-content-section canvas-selectable ${selectedId === section.id ? 'canvas-selected' : ''}`}
            onClick={() => onSelect?.(section.id)}
            onKeyDown={(event) => { if ((event.key === 'Enter' || event.key === ' ') && onSelect) onSelect(section.id) }}
            tabIndex={onSelect ? 0 : undefined}
            aria-label={`Select ${section.title} section`}
          >
            <div className="portfolio-section-heading"><h2>{section.title}</h2><span>{String(index + 1).padStart(2, '0')}</span></div>
            {section.title.toLowerCase().includes('project') ? (
              <div className="portfolio-project-grid">{section.body.split('\n').filter(Boolean).map((line, lineIndex) => {
                const [title, ...description] = line.split('—')
                return <article className="portfolio-project" key={`${section.id}-${lineIndex}`}><div className={`portfolio-project-art project-art-${lineIndex % 2}`} /><h3>{title.trim()}</h3><p>{description.join('—').trim()}</p></article>
              })}</div>
            ) : <p className="portfolio-section-body">{section.body}</p>}
            {(section.videoUrl || (section.images && section.images.length > 0)) && (
              <div className="portfolio-section-media">
                {section.videoUrl && (
                  <div className="portfolio-section-video-wrap">
                    <video className="portfolio-section-video" src={section.videoUrl} controls playsInline preload="metadata" />
                  </div>
                )}
                {section.images && section.images.length > 0 && (
                  <div className={`portfolio-section-gallery count-${Math.min(section.images.length, 5)}`}>
                    {section.images.slice(0, 5).map((imgSrc, imgIdx) => (
                      <figure className="portfolio-section-image-card" key={`${section.id}-img-${imgIdx}`}>
                        <img src={imgSrc} alt={`${section.title} visual ${imgIdx + 1}`} loading="lazy" />
                      </figure>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>
        ))}
        {!portfolio.sections.some((section) => section.visible) && <p className="portfolio-empty">Your visible sections will appear here.</p>}
      </div>
      <footer className="portfolio-footer"><span>{portfolio.name}</span><span>{portfolio.domain}</span></footer>
    </article>
  )
}

export function PortfolioPreviewFrame({ preview = false }: { preview?: boolean }) {
  const { portfolio } = usePortfolio()
  return <PortfolioCanvas portfolio={portfolio} preview={preview} />
}
