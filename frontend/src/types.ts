export type TemplateId = 'atelier' | 'kinetix' | 'monograph' | 'tensor' | 'metric' | 'folio' | 'side-a' | 'clientstyle' | (string & {})

export type PortfolioSection = {
  id: string
  title: string
  body: string
  visible: boolean
  images?: string[]
  videoUrl?: string
}

export type PortfolioDesign = {
  accent: string
  font: string
  headingSize: number
  alignment: 'left' | 'center' | 'right'
  pageColor: string
  pageTextColor: string
}

export type PortfolioState = {
  name: string
  headline: string
  location: string
  bio: string
  templateId: TemplateId
  design: PortfolioDesign
  sections: PortfolioSection[]
  domain: string
  slug?: string
  seoTitle: string
  seoDescription: string
  published: boolean
}
