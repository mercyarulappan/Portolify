import { useEffect, useRef } from 'react'
import type { Template } from '../data'
import { getTemplate } from '../data'
import type { PortfolioState } from '../types'

type Props = {
  portfolio: PortfolioState
  template?: Template
  syncProfile?: boolean
  viewport?: 'desktop' | 'tablet' | 'mobile'
  className?: string
}

export default function TemplatePreview({ portfolio, template: providedTemplate, syncProfile = false, viewport = 'desktop', className = '' }: Props) {
  const template = providedTemplate ?? getTemplate(portfolio.templateId)
  const frameRef = useRef<HTMLIFrameElement>(null)
  const previewUrl = template.previewUrl
  const isUserTemplate = previewUrl?.startsWith('/template-user/') ?? false
  const frameKey = isUserTemplate
    ? `${portfolio.templateId}-${viewport}`
    : `${portfolio.templateId}-${portfolio.name}-${portfolio.headline}-${portfolio.bio}-${portfolio.location}-${JSON.stringify(portfolio.design)}-${viewport}`
  const profile = {
    type: 'portfolify-profile',
    name: portfolio.name,
    headline: portfolio.headline,
    location: portfolio.location,
    bio: portfolio.bio,
    sections: portfolio.sections,
    design: portfolio.design,
  }
  useEffect(() => {
    if (syncProfile && isUserTemplate) frameRef.current?.contentWindow?.postMessage(profile, '*')
  }, [syncProfile, isUserTemplate, portfolio.name, portfolio.headline, portfolio.location, portfolio.bio, portfolio.sections, portfolio.design])

  if (!previewUrl) return null
  const previewParams = new URLSearchParams({ viewport })
  if (!isUserTemplate) {
    previewParams.set('name', portfolio.name)
    previewParams.set('headline', portfolio.headline)
    previewParams.set('location', portfolio.location)
    previewParams.set('bio', portfolio.bio)
    previewParams.set('accent', portfolio.design.accent)
    previewParams.set('pageColor', portfolio.design.pageColor)
    previewParams.set('pageTextColor', portfolio.design.pageTextColor)
    previewParams.set('font', portfolio.design.font)
    previewParams.set('headingSize', String(portfolio.design.headingSize))
    previewParams.set('alignment', portfolio.design.alignment)
  }

  return (
    <iframe
      ref={frameRef}
      key={frameKey}
      className={`isolated-template-preview viewport-${viewport} ${className}`}
      src={`${previewUrl}${previewUrl.includes('?') ? '&' : '?'}${previewParams.toString()}`}
      title={`${template.name} live preview`}
      sandbox={isUserTemplate ? 'allow-scripts allow-forms' : undefined}
      onLoad={() => {
        if (syncProfile && isUserTemplate) frameRef.current?.contentWindow?.postMessage(profile, '*')
      }}
    />
  )
}
