import { useState } from 'react'
import { ArrowDown, ArrowUp, Eye, EyeOff, ImagePlus, Monitor, Plus, Save, Smartphone, Tablet, Trash2, Video, X } from 'lucide-react'
import { EditorHeader } from '../components/SiteChrome'
import PortfolioCanvas from '../components/PortfolioCanvas'
import { usePortfolio } from '../store'
import TemplatePreview from '../templates/TemplatePreview'
import { useTemplateCatalog } from '../templates/templateCatalog'

const sectionIcons: Record<string, string> = {
  About: 'article', Skills: 'code', Experience: 'work', 'Selected Projects': 'folder_open',
  Education: 'school', Publications: 'verified', Contact: 'mail',
}

export default function EditorPage({ mode = 'Canvas' }: { mode?: 'Canvas' | 'Content' }) {
  const { portfolio, templateResetNotice, updatePortfolio, updateSection, addSection, deleteSection, moveSection, saveNow, saveStatus } = usePortfolio()
  const { templates } = useTemplateCatalog()
  const [selectedId, setSelectedId] = useState('profile')
  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop')
  const [showAddSection, setShowAddSection] = useState(false)
  const [newSectionTitle, setNewSectionTitle] = useState('')
  const section = portfolio.sections.find((item) => item.id === selectedId)
  const selectedTemplate = templates.find((item) => item.id === portfolio.templateId)
  const selectedLabel = selectedId === 'profile' ? 'Profile Header' : section?.title ?? 'Profile Header'

  function addNewSection() {
    const title = newSectionTitle.trim()
    if (!title) return
    setSelectedId(addSection(title))
    setNewSectionTitle('')
    setShowAddSection(false)
  }

  return (
    <div className="editor-page">
      <EditorHeader active={mode} />
      <div className="editor-workspace">
        <aside className="content-sidebar">
          <div className="sidebar-heading"><span>Content Outline</span><code>{portfolio.sections.length + 1}</code></div>
          <nav className="section-navigation" aria-label="Portfolio sections">
            <button type="button" className={`section-nav-item ${selectedId === 'profile' ? 'active' : ''}`} onClick={() => setSelectedId('profile')}><span><i className="material-symbol">{'person'}</i>Profile</span><i className="nav-indicator" /></button>
            {portfolio.sections.map((item, index) => (
              <div className={`section-nav-item-wrap ${selectedId === item.id ? 'active-wrap' : ''}`} key={item.id}>
                <button type="button" className={`section-nav-item ${selectedId === item.id ? 'active' : ''}`} onClick={() => setSelectedId(item.id)}>
                  <span><i className="material-symbol">{sectionIcons[item.title] ?? 'article'}</i>{item.title}</span>
                  {item.visible ? <i className="nav-indicator" /> : <EyeOff size={12} className="muted-icon" />}
                </button>
                <div className="section-order-actions">
                  <button type="button" aria-label={`Move ${item.title} up`} disabled={index === 0} onClick={() => moveSection(item.id, -1)}><ArrowUp size={12} /></button>
                  <button type="button" aria-label={`Move ${item.title} down`} disabled={index === portfolio.sections.length - 1} onClick={() => moveSection(item.id, 1)}><ArrowDown size={12} /></button>
                </div>
              </div>
            ))}
          </nav>
          <button type="button" className="button button-secondary add-section-button" aria-expanded={showAddSection} onClick={() => setShowAddSection((open) => !open)}><Plus size={15} /> Add section</button>
          {showAddSection && <div className="add-section-panel"><label htmlFor="new-section-title">Section name</label><input id="new-section-title" autoFocus placeholder="e.g. Awards" value={newSectionTitle} onChange={(event) => setNewSectionTitle(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') addNewSection() }} /><button type="button" className="button button-primary" disabled={!newSectionTitle.trim()} onClick={addNewSection}>Add section</button></div>}
          <div className="sidebar-bottom"><span>Changes save automatically</span><span className={saveStatus === 'Save failed' ? 'status-error' : ''}>{saveStatus}</span></div>
        </aside>

        <main className="canvas-workspace manga-halftone">
          <div className="canvas-status-bar">
            <span className="selected-indicator">Selected: {selectedLabel}</span>
            <div className="canvas-toolbar-right">
              <span className="canvas-template-label">Template: {selectedTemplate?.name ?? portfolio.templateId}</span>
              {mode === 'Canvas' && <div className="viewport-control" role="group" aria-label="Preview viewport">
                {([
                  ['desktop', Monitor],
                  ['tablet', Tablet],
                  ['mobile', Smartphone],
                ] as const).map(([size, Icon]) => <button key={size} type="button" aria-label={`${size} preview`} className={viewport === size ? 'active' : ''} onClick={() => setViewport(size)}><Icon size={14} /></button>)}
              </div>}
              <button className="button button-secondary compact-button save-now" onClick={() => saveNow()}><Save size={14} /> Save now</button>
            </div>
          </div>
          {templateResetNotice && <p className="template-reset-notice" role="status">Your previous template is preview/download-only. Switched to Atelier Editorial; your portfolio content is unchanged.</p>}
          {mode === 'Canvas' ? <div className={`canvas-viewport viewport-${viewport}`}>{selectedTemplate?.previewUrl ? <TemplatePreview portfolio={portfolio} template={selectedTemplate} syncProfile={selectedTemplate.syncProfile} viewport={viewport} /> : <PortfolioCanvas portfolio={portfolio} selectedId={selectedId} onSelect={setSelectedId} />}</div> : (
            <div className="content-mode-panel">
              <div className="content-mode-heading"><div><span className="section-kicker">STRUCTURED CONTENT</span><h1>Your story, section by section.</h1></div><p>Changes are reflected in the live portfolio preview as you edit.</p></div>
              <div className="content-mode-profile">
                <h2>Profile</h2>
                <div className="content-mode-profile-grid">
                  <label className="field-control"><span>profile.name</span><input value={portfolio.name} onChange={(event) => updatePortfolio({ name: event.target.value })} /></label>
                  <label className="field-control"><span>profile.headline</span><input value={portfolio.headline} onChange={(event) => updatePortfolio({ headline: event.target.value })} /></label>
                  <label className="field-control"><span>profile.location</span><input value={portfolio.location} onChange={(event) => updatePortfolio({ location: event.target.value })} /></label>
                  <label className="field-control"><span>profile.bio</span><textarea rows={3} value={portfolio.bio} onChange={(event) => updatePortfolio({ bio: event.target.value })} /></label>
                </div>
              </div>
              {portfolio.sections.map((item, index) => <section className={`content-mode-section ${selectedId === item.id ? 'selected' : ''}`} key={item.id} onClick={() => setSelectedId(item.id)}>
                <header><span>{String(index + 1).padStart(2, '0')} / SECTION</span><input aria-label={`${item.title} section title`} value={item.title} onChange={(event) => updateSection(item.id, { title: event.target.value })} /><button type="button" role="switch" aria-label={`${item.visible ? 'Hide' : 'Show'} ${item.title}`} aria-checked={item.visible} onClick={(event) => { event.stopPropagation(); updateSection(item.id, { visible: !item.visible }) }}>{item.visible ? <Eye size={14} /> : <EyeOff size={14} />}</button></header>
                <textarea aria-label={`${item.title} section content`} rows={3} value={item.body} onChange={(event) => updateSection(item.id, { body: event.target.value })} />
              </section>)}
            </div>
          )}
        </main>

        <aside className="properties-sidebar">
          <div className="inspector-heading"><span>Inspector</span><b>{selectedLabel}</b></div>
          {selectedId === 'profile' ? (
            <div className="inspector-section">
              <label className="inspector-label">Profile content</label>
              <label className="field-control"><span>profile.name</span><input value={portfolio.name} onChange={(event) => updatePortfolio({ name: event.target.value })} /></label>
              <label className="field-control"><span>profile.headline</span><input value={portfolio.headline} onChange={(event) => updatePortfolio({ headline: event.target.value })} /></label>
              <label className="field-control"><span>profile.location</span><input value={portfolio.location} onChange={(event) => updatePortfolio({ location: event.target.value })} /></label>
              <label className="field-control"><span>profile.bio</span><textarea rows={4} value={portfolio.bio} onChange={(event) => updatePortfolio({ bio: event.target.value })} /></label>
            </div>
          ) : section ? (
            <div className="inspector-section">
              <label className="inspector-label">Section content</label>
              <label className="field-control"><span>sections[].title</span><input value={section.title} onChange={(event) => updateSection(section.id, { title: event.target.value })} /></label>
              <label className="field-control"><span>sections[].content</span><textarea rows={8} value={section.body} onChange={(event) => updateSection(section.id, { body: event.target.value })} /></label>
              <div className="section-media-controls">
                <div className="section-media-group">
                  <div className="section-media-header">
                    <span>Section images ({section.images?.length ?? 0}/5)</span>
                    {(section.images?.length ?? 0) < 5 && (
                      <label className="media-upload-btn">
                        <ImagePlus size={13} />
                        <span>Add images</span>
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          hidden
                          onChange={(event) => {
                            const files = Array.from(event.target.files ?? [])
                            if (!files.length) return
                            const existing = section.images ?? []
                            const remaining = Math.max(0, 5 - existing.length)
                            const toRead = files.slice(0, remaining)
                            Promise.all(
                              toRead.map(
                                (file) =>
                                  new Promise<string>((resolve) => {
                                    const reader = new FileReader()
                                    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '')
                                    reader.readAsDataURL(file)
                                  }),
                              ),
                            ).then((results) => {
                              const valid = results.filter(Boolean)
                              if (valid.length) updateSection(section.id, { images: [...existing, ...valid].slice(0, 5) })
                            })
                            event.target.value = ''
                          }}
                        />
                      </label>
                    )}
                  </div>
                  {section.images && section.images.length > 0 && (
                    <div className="section-image-thumbs">
                      {section.images.map((img, idx) => (
                        <div className="section-image-thumb" key={`${section.id}-thumb-${idx}`}>
                          <img src={img} alt={`Section upload ${idx + 1}`} />
                          <button
                            type="button"
                            aria-label={`Remove image ${idx + 1}`}
                            onClick={() => updateSection(section.id, { images: section.images?.filter((_, i) => i !== idx) })}
                          >
                            <X size={11} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div className="section-media-group">
                  <div className="section-media-header">
                    <span>Section MP4 video</span>
                    <label className="media-upload-btn">
                      <Video size={13} />
                      <span>{section.videoUrl ? 'Replace video' : 'Add MP4'}</span>
                      <input
                        type="file"
                        accept="video/mp4,video/webm"
                        hidden
                        onChange={(event) => {
                          const file = event.target.files?.[0]
                          if (!file) return
                          const reader = new FileReader()
                          reader.onload = () => {
                            if (typeof reader.result === 'string') updateSection(section.id, { videoUrl: reader.result })
                          }
                          reader.readAsDataURL(file)
                          event.target.value = ''
                        }}
                      />
                    </label>
                  </div>
                  {section.videoUrl && (
                    <div className="section-video-chip">
                      <span>MP4 video attached</span>
                      <button type="button" aria-label="Remove video" onClick={() => updateSection(section.id, { videoUrl: undefined })}>
                        <X size={12} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
              <button type="button" className={`visibility-control ${section.visible ? 'is-visible' : ''}`} role="switch" aria-checked={section.visible} onClick={() => updateSection(section.id, { visible: !section.visible })}><span>{section.visible ? <Eye size={14} /> : <EyeOff size={14} />} Visible on site</span><i><b /></i></button>
              <button type="button" className="button button-danger delete-section-button" onClick={() => { deleteSection(section.id); setSelectedId('profile') }}><Trash2 size={14} /> Delete section</button>
            </div>
          ) : null}
          <div className="inspector-separator" />
          <div className="inspector-section">
            <span className="inspector-label">Typography</span>
            <div className="inspector-row">
              <label className="select-control"><span>Font</span><select value={portfolio.design.font} onChange={(event) => updatePortfolio({ design: { ...portfolio.design, font: event.target.value } })}><option value="Newsreader, Georgia, serif">Newsreader</option><option value="Manrope, sans-serif">Manrope</option><option value="JetBrains Mono, monospace">JetBrains Mono</option><option value='"Source Sans 3", sans-serif'>Source Sans 3</option></select></label>
              <label className="select-control"><span>Heading</span><select value={portfolio.design.headingSize} onChange={(event) => updatePortfolio({ design: { ...portfolio.design, headingSize: Number(event.target.value) } })}><option value={28}>28px</option><option value={36}>36px</option><option value={44}>44px</option></select></label>
            </div>
          </div>
          <div className="inspector-section">
            <span className="inspector-label">Alignment</span>
            <div className="alignment-control">{(['left', 'center', 'right'] as const).map((alignment) => <button key={alignment} type="button" aria-label={`Align ${alignment}`} className={portfolio.design.alignment === alignment ? 'active' : ''} onClick={() => updatePortfolio({ design: { ...portfolio.design, alignment } })}><i className={`align-icon align-${alignment}`} /></button>)}</div>
          </div>
          <div className="inspector-section">
            <span className="inspector-label">Colors &amp; Surface</span>
            <div className="surface-swatches">{[['#FBF8F3', '#1C1917'], ['#FFFFFF', '#111111'], ['#0D1117', '#E6EDF3'], ['#F2F5F3', '#14241B']].map(([color, foreground]) => <button key={color} type="button" aria-label={`Set ${color} page background`} className={portfolio.design.pageColor === color ? 'selected' : ''} style={{ backgroundColor: color }} onClick={() => updatePortfolio({ design: { ...portfolio.design, pageColor: color, pageTextColor: foreground, ...(color === '#0D1117' ? { font: 'Manrope, sans-serif' } : {}) } })}><span style={{ color: foreground }}>Aa</span></button>)}</div>
          </div>
          <label className="accent-control"><span>Accent color</span><input type="color" value={portfolio.design.accent} onChange={(event) => updatePortfolio({ design: { ...portfolio.design, accent: event.target.value } })} /></label>
        </aside>
      </div>
    </div>
  )
}
