import { getTemplate } from '../data'
import type { Template } from '../data'
import type { TemplateId } from '../types'
import type { PortfolioState } from '../types'

export function TemplateArtwork({ template, compact = false }: { template: Template; compact?: boolean }) {
  return (
    <div
      className={`template-artwork artwork-${template.id} ${compact ? 'compact-artwork' : ''}`}
      style={{ '--portfolio-bg': template.background, '--portfolio-fg': template.foreground, '--portfolio-muted': template.muted, '--portfolio-border': template.border, '--portfolio-accent': template.accent, '--portfolio-font': template.font } as React.CSSProperties}
    >
      <div className="artwork-topline"><span>{template.mark}</span><span>{template.label.replace(' style', '')}</span></div>
      {template.id === 'metric' ? (
        <div className="artwork-metrics">{['98.4%', '14', '3.2M'].map((value, index) => <div key={value}><b>{value}</b><small>{['F1 Score', 'Notebooks', 'Rows'][index]}</small></div>)}</div>
      ) : template.id === 'folio' ? (
        <div className="artwork-lines"><i /><i /><i /></div>
      ) : (
        <div className={`artwork-scene scene-${template.id}`}>
          <span className="scene-orbit orbit-one" /><span className="scene-orbit orbit-two" />
          <span className="scene-center">{template.id === 'atelier' ? 'FORM / 01' : template.id === 'kinetix' ? '0x4F2A' : template.id === 'tensor' ? '∑ 0.984' : '№ 01'}</span>
        </div>
      )}
      <div className="artwork-caption">
        <strong>{template.previewTitle}</strong>
        <span>{template.id === 'kinetix' ? 'Rust / LLVM · 2025' : 'Selected work · 2025'}</span>
      </div>
    </div>
  )
}

export function LivePortfolioMini({ portfolio, templateId }: { portfolio: PortfolioState; templateId?: TemplateId }) {
  const template = getTemplate(templateId ?? portfolio.templateId)
  return (
    <div className={`live-mini tpl-${template.id}`} style={{ backgroundColor: template.background, color: template.foreground, fontFamily: template.font }}>
      <div className="live-mini-nav"><b>{portfolio.name.split(' ').map((word) => word[0]).join('. ')}.</b><span>Work&nbsp;&nbsp;&nbsp; Papers&nbsp;&nbsp;&nbsp; CV</span></div>
      <div className="live-mini-content">
        <small style={{ color: template.accent }}>{portfolio.location}</small>
        <h3>{portfolio.name}</h3>
        <p>{portfolio.headline}</p>
        <div className="live-mini-projects">
          <div><span className="mini-project-image"><i /></span><b>Kuro Compiler Engine</b><small>2025 · Rust / LLVM</small></div>
          <div><span className="mini-project-image mini-project-alt"><i /></span><b>Mesh Trace Visualizer</b><small>2024 · WebGPU</small></div>
        </div>
      </div>
    </div>
  )
}
