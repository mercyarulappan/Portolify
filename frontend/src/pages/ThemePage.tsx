import { ArrowRight, Check } from 'lucide-react'
import { EditorHeader } from '../components/SiteChrome'
import PortfolioCanvas from '../components/PortfolioCanvas'
import { isEditableTemplate } from '../data'
import { usePortfolio } from '../store'
import TemplatePreview from '../templates/TemplatePreview'
import { useTemplateCatalog } from '../templates/templateCatalog'

const palettes = [
  { label: 'Warm Cream', color: '#FBF8F3', foreground: '#1C1917' },
  { label: 'Crisp White', color: '#FFFFFF', foreground: '#111111' },
  { label: 'Obsidian Dark', color: '#0D1117', foreground: '#E6EDF3' },
  { label: 'Soft Sage', color: '#F2F5F3', foreground: '#14241B' },
]

export default function ThemePage() {
  const { portfolio, updatePortfolio, setTemplate } = usePortfolio()
  const { templates } = useTemplateCatalog()
  const editableTemplates = templates.filter((template) => isEditableTemplate(template.id))
  const selectedTemplate = editableTemplates.find((template) => template.id === portfolio.templateId)
  return (
    <div className="editor-page">
      <EditorHeader active="Theme" />
      <main className="theme-workspace">
        <aside className="theme-rail">
          <span className="section-kicker">DESIGN SYSTEM</span>
          <h1>Make it yours.</h1>
          <p>Choose one of the six editable templates, then adjust its design. Other templates are preview-only in the gallery.</p>
          <div className="theme-template-list">{editableTemplates.map((template) => <button key={template.id} className={portfolio.templateId === template.id ? 'active' : ''} onClick={() => setTemplate(template.id)}><span className="theme-dot" style={{ backgroundColor: template.background, borderColor: template.border }} /><span><b>{template.name}</b><small>{template.label}</small></span>{portfolio.templateId === template.id && <Check size={15} />}</button>)}</div>
          <a className="button button-secondary theme-open-editor" href="/editor">Back to editor <ArrowRight size={15} /></a>
        </aside>
        <section className="theme-preview-area">
          <div className="theme-preview-top"><div><span className="section-kicker">LIVE PREVIEW</span><h2>{selectedTemplate?.name ?? 'Choose an editable template'}</h2></div><code>Changes update instantly</code></div>
          <div className="theme-preview-frame">{selectedTemplate?.previewUrl ? <TemplatePreview portfolio={portfolio} template={selectedTemplate} syncProfile={selectedTemplate.syncProfile} viewport="desktop" /> : <PortfolioCanvas portfolio={portfolio} preview />}</div>
        </section>
        <aside className="theme-settings">
          <h2>Customize template</h2>
          <p className="settings-description">Small refinements make a big difference.</p>
          <div className="inspector-section"><span className="inspector-label">Color palette</span><div className="palette-options">{palettes.map((palette) => <button type="button" className={portfolio.design.pageColor === palette.color ? 'selected' : ''} key={palette.color} onClick={() => updatePortfolio({ design: { ...portfolio.design, pageColor: palette.color, pageTextColor: palette.foreground } })}><i style={{ backgroundColor: palette.color }} /><span>{palette.label}</span>{portfolio.design.pageColor === palette.color && <Check size={14} />}</button>)}</div></div>
          <label className="settings-control">Accent color<span><input type="color" value={portfolio.design.accent} onChange={(event) => updatePortfolio({ design: { ...portfolio.design, accent: event.target.value } })} /><code>{portfolio.design.accent.toUpperCase()}</code></span></label>
          <label className="settings-control">Typography<select value={portfolio.design.font} onChange={(event) => updatePortfolio({ design: { ...portfolio.design, font: event.target.value } })}><option value="Newsreader, Georgia, serif">Newsreader</option><option value="Manrope, sans-serif">Manrope</option><option value="JetBrains Mono, monospace">JetBrains Mono</option><option value='"Source Sans 3", sans-serif'>Source Sans 3</option></select></label>
          <label className="settings-control">Heading size <span className="range-value">{portfolio.design.headingSize}px</span><input type="range" min="28" max="48" step="2" value={portfolio.design.headingSize} onChange={(event) => updatePortfolio({ design: { ...portfolio.design, headingSize: Number(event.target.value) } })} /></label>
          <label className="settings-control">Content alignment<select value={portfolio.design.alignment} onChange={(event) => updatePortfolio({ design: { ...portfolio.design, alignment: event.target.value as 'left' | 'center' | 'right' } })}><option value="left">Left aligned</option><option value="center">Centered</option><option value="right">Right aligned</option></select></label>
        </aside>
      </main>
    </div>
  )
}
