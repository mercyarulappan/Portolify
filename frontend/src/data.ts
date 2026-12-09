import type { PortfolioDesign, PortfolioSection, PortfolioState, TemplateId } from './types'

export type Template = {
  id: TemplateId
  name: string
  category: string
  label: string
  description: string
  previewTitle: string
  badge?: string
  background: string
  foreground: string
  muted: string
  border: string
  accent: string
  font: string
  mark: string
  previewUrl?: string
  previewVideoUrl?: string
  previewImageUrls?: string[]
  sourceId?: string
  templateType?: 'react-vite' | 'html-css-js'
  syncProfile?: boolean
}

export const templates: Template[] = [
  {
    id: 'atelier',
    name: 'Atelier Editorial',
    category: 'Designer',
    label: 'Editorial style',
    description: 'Warm cream paper, Newsreader serif headlines, and gallery-grade case study spreads.',
    previewTitle: 'Case Studies & Art Direction',
    badge: 'Popular',
    background: '#FBF8F3',
    foreground: '#1C1917',
    muted: '#57534E',
    border: '#E7E0D5',
    accent: '#A9202B',
    font: 'Newsreader, Georgia, serif',
    mark: 'ATELIER',
  },
  {
    id: 'kinetix',
    name: 'Kinetix Systems',
    category: 'Developer',
    label: 'Futuristic style',
    description: 'Midnight obsidian grid with monospace stack badges and live repository cards.',
    previewTitle: 'Systems Architecture & OSS',
    badge: 'Dark',
    background: '#0D1117',
    foreground: '#E6EDF3',
    muted: '#8B949E',
    border: '#30363D',
    accent: '#58A6FF',
    font: 'Manrope, sans-serif',
    mark: '~/kinetix',
  },
  {
    id: 'monograph',
    name: 'Monograph Swiss',
    category: 'Minimal',
    label: 'Monochrome style',
    description: 'Crisp black-and-white Swiss typography with numbered indices and zero clutter.',
    previewTitle: 'Swiss Grid & Spatial Index',
    background: '#FFFFFF',
    foreground: '#111111',
    muted: '#52525B',
    border: '#E4E4E7',
    accent: '#171717',
    font: 'Manrope, sans-serif',
    mark: 'MONOGRAPH',
  },
  {
    id: 'tensor',
    name: 'Tensor Lab',
    category: 'AI Engineer',
    label: 'Modern style',
    description: 'Model benchmark tables, paper citations, and demo links for ML engineers.',
    previewTitle: 'LLM Inference & Benchmarks',
    badge: 'BibTeX',
    background: '#0F172A',
    foreground: '#F8FAFC',
    muted: '#94A3B8',
    border: '#1E293B',
    accent: '#34D399',
    font: 'Manrope, sans-serif',
    mark: 'TENSOR LAB',
  },
  {
    id: 'metric',
    name: 'Metric Archive',
    category: 'Data Scientist',
    label: 'Professional style',
    description: 'Clean analytical cards for notebooks, causal studies, and interactive charts.',
    previewTitle: 'Quantitative Modeling & Notebooks',
    background: '#F4F6F8',
    foreground: '#111827',
    muted: '#667085',
    border: '#D1D5DB',
    accent: '#2563EB',
    font: '"Source Sans 3", sans-serif',
    mark: 'METRIC ARCHIVE',
  },
  {
    id: 'folio',
    name: 'Folio One',
    category: 'Student',
    label: 'Creative style',
    description: 'Warm sage editorial layout highlighting internships, hackathons, and coursework.',
    previewTitle: 'Graduate Projects & Coursework',
    background: '#F2F5F3',
    foreground: '#14241B',
    muted: '#586B60',
    border: '#D5E0D9',
    accent: '#557565',
    font: 'Newsreader, Georgia, serif',
    mark: 'FOLIO ONE',
  },
  {
    id: 'side-a',
    name: 'Side A',
    category: 'Developer',
    label: 'Music player style',
    description: 'A dark music-player portfolio with albums, tracks, lyrics, equalizers, and playlist-style skills.',
    previewTitle: 'Orbit Dashboard',
    badge: 'Interactive',
    background: '#0F0C16',
    foreground: '#F1ECF8',
    muted: '#9C92B3',
    border: '#2F2740',
    accent: '#FF5D8F',
    font: '"Figtree", system-ui, sans-serif',
    mark: 'SIDE A',
    previewUrl: '/template-apps/side-a/index.html',
    sourceId: 'side-a',
    templateType: 'react-vite',
  },
  {
    id: 'clientstyle',
    name: 'Portfolio API',
    category: 'Developer',
    label: 'API client style',
    description: 'A Postman-inspired portfolio with collection navigation, mock requests, JSON responses, and pagination.',
    previewTitle: 'Portfolio API',
    badge: 'Interactive',
    background: '#14161A',
    foreground: '#DFE3EA',
    muted: '#8C94A5',
    border: '#2F3440',
    accent: '#FF6C37',
    font: '"DM Sans", system-ui, sans-serif',
    mark: 'PORTFOLIO API',
    previewUrl: '/template-apps/clientstyle/index.html',
    sourceId: 'clientstyle',
    templateType: 'react-vite',
  },
]

const editableTemplateIds = new Set(['atelier', 'kinetix', 'monograph', 'tensor', 'metric', 'folio'])

export function isEditableTemplate(id: TemplateId) {
  return editableTemplateIds.has(id)
}

export const initialSections: PortfolioSection[] = [
  {
    id: 'about',
    title: 'About',
    body: 'I build thoughtful systems at the intersection of software, design, and the real world.',
    visible: true,
  },
  {
    id: 'skills',
    title: 'Skills',
    body: 'TypeScript · React · Rust · Distributed Systems · Product Design',
    visible: true,
  },
  {
    id: 'experience',
    title: 'Experience',
    body: 'Principal Runtime Architect — Sora Compute\nLeading the core Rust execution engine and scheduler team. · 2023 – Present',
    visible: true,
  },
  {
    id: 'projects',
    title: 'Selected Projects',
    body: 'Kuro Compiler Engine — Incremental Rust & LLVM graph compiler reducing cold builds by 64%.\nMesh Trace Visualizer — Real-time WebGPU flamegraph inspector for distributed RPC clusters.',
    visible: true,
  },
  {
    id: 'education',
    title: 'Education',
    body: 'M.Eng. Computer Science — University of Tokyo · 2022',
    visible: true,
  },
  {
    id: 'certifications',
    title: 'Publications',
    body: 'Practical Determinism in Distributed Systems — Systems Research Review, 2025',
    visible: true,
  },
  {
    id: 'contact',
    title: 'Contact',
    body: 'hello@kenjitakahashi.dev · Tokyo, Japan',
    visible: true,
  },
]

const initialDesign: PortfolioDesign = {
  accent: '#A9202B',
  font: 'Newsreader, Georgia, serif',
  headingSize: 36,
  alignment: 'left',
  pageColor: '#FBF8F3',
  pageTextColor: '#1C1917',
}

export const initialPortfolio: PortfolioState = {
  name: 'Kenji Takahashi',
  headline: 'Staff Systems Engineer & AI Infrastructure',
  location: 'Tokyo, Japan • Systems & AI',
  bio: 'Staff systems engineer designing deterministic compilers, WebGPU telemetry tools, and low-latency inference runtimes.',
  templateId: 'atelier',
  design: initialDesign,
  sections: initialSections,
  domain: '',
  seoTitle: 'Kenji Takahashi — Systems Engineer',
  seoDescription: 'Systems engineer building compilers, telemetry tools, and inference runtimes.',
  published: false,
}

export const getTemplate = (id: TemplateId) => templates.find((template) => template.id === id) ?? templates[0]
