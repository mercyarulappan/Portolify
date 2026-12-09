const templateDefaults = {
  atelier: { bg: '#FBF8F3', fg: '#1C1917', accent: '#A9202B', font: 'Newsreader, Georgia, serif' },
  kinetix: { bg: '#0D1117', fg: '#E6EDF3', accent: '#58A6FF', font: 'Manrope, sans-serif' },
  monograph: { bg: '#FFFFFF', fg: '#111111', accent: '#171717', font: 'Manrope, sans-serif' },
  tensor: { bg: '#0F172A', fg: '#F8FAFC', accent: '#34D399', font: 'Manrope, sans-serif' },
  metric: { bg: '#F4F6F8', fg: '#111827', accent: '#2563EB', font: '"Source Sans 3", sans-serif' },
  folio: { bg: '#F2F5F3', fg: '#14241B', accent: '#557565', font: 'Newsreader, Georgia, serif' },
}

function safeText(value, fallback = '', maxLength = 2000) {
  return typeof value === 'string' ? value.slice(0, maxLength) : fallback
}

function validColor(value, fallback) {
  return typeof value === 'string' && /^#[\da-f]{3,8}$/i.test(value) ? value : fallback
}

function validFont(value, fallback) {
  return typeof value === 'string' && value.length <= 120 && /^[\w\s,"'()-]+$/.test(value) ? value : fallback
}

export function normalizedPortfolio(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw Object.assign(new Error('A portfolio object is required.'), { status: 400 })
  }
  const templateId = safeText(value.templateId, '', 80)
  if (!templateId) throw Object.assign(new Error('Select a portfolio template before publishing.'), { status: 400 })
  const sections = Array.isArray(value.sections) ? value.sections.slice(0, 60).map((section, index) => ({
    id: safeText(section?.id, `section-${index}`, 100),
    title: safeText(section?.title, 'Section', 120),
    body: safeText(section?.body, '', 10000),
    visible: section?.visible !== false,
  })) : []
  const defaults = templateDefaults[templateId] || templateDefaults.atelier
  const design = value.design && typeof value.design === 'object' ? value.design : {}
  const alignment = ['left', 'center', 'right'].includes(design.alignment) ? design.alignment : 'left'
  return {
    templateId,
    name: safeText(value.name, 'Your Name', 120),
    headline: safeText(value.headline, '', 240),
    location: safeText(value.location, '', 160),
    bio: safeText(value.bio, '', 3000),
    domain: safeText(value.domain, '', 253),
    seoTitle: safeText(value.seoTitle, '', 160),
    seoDescription: safeText(value.seoDescription, '', 320),
    design: {
      pageColor: validColor(design.pageColor, defaults.bg),
      pageTextColor: validColor(design.pageTextColor, defaults.fg),
      accent: validColor(design.accent, defaults.accent),
      font: validFont(design.font, defaults.font),
      headingSize: Number.isFinite(design.headingSize) ? Math.min(72, Math.max(20, design.headingSize)) : 36,
      alignment,
    },
    sections,
  }
}
