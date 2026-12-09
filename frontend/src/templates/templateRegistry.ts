import type { TemplateId } from '../types'

export type TemplateTechnology = 'react-vite' | 'html-css-js'

export type TemplateRegistryEntry = {
  id: TemplateId
  name: string
  technology: TemplateTechnology
  previewUrl?: string
  sourceId?: string
  supportedSizes: Array<'mobile' | 'tablet' | 'desktop'>
  exportFiles: string[]
  entryComponent: string
}

export const templateRegistry: TemplateRegistryEntry[] = [
  { id: 'atelier', name: 'Atelier Editorial', technology: 'react-vite', supportedSizes: ['mobile', 'tablet', 'desktop'], entryComponent: 'PortfolioCanvas', exportFiles: [] },
  { id: 'kinetix', name: 'Kinetix Systems', technology: 'react-vite', supportedSizes: ['mobile', 'tablet', 'desktop'], entryComponent: 'PortfolioCanvas', exportFiles: [] },
  { id: 'monograph', name: 'Monograph Swiss', technology: 'react-vite', supportedSizes: ['mobile', 'tablet', 'desktop'], entryComponent: 'PortfolioCanvas', exportFiles: [] },
  { id: 'tensor', name: 'Tensor Lab', technology: 'react-vite', supportedSizes: ['mobile', 'tablet', 'desktop'], entryComponent: 'PortfolioCanvas', exportFiles: [] },
  { id: 'metric', name: 'Metric Archive', technology: 'react-vite', supportedSizes: ['mobile', 'tablet', 'desktop'], entryComponent: 'PortfolioCanvas', exportFiles: [] },
  { id: 'folio', name: 'Folio One', technology: 'react-vite', supportedSizes: ['mobile', 'tablet', 'desktop'], entryComponent: 'PortfolioCanvas', exportFiles: [] },
  {
    id: 'side-a',
    name: 'Side A',
    technology: 'react-vite',
    previewUrl: '/template-apps/side-a/index.html',
    sourceId: 'side-a',
    supportedSizes: ['mobile', 'tablet', 'desktop'],
    entryComponent: 'SideAApp',
    exportFiles: [
      'index.html',
      'package.json',
      'vite.config.js',
      'README.md',
      'src/main.jsx',
      'src/App.jsx',
      'src/styles.css',
      'src/data/portfolio.js',
      'src/hooks/usePagination.js',
      'src/hooks/usePlayer.js',
      'src/utils/format.js',
      'src/components/About.jsx',
      'src/components/AlbumCard.jsx',
      'src/components/AlbumDetail.jsx',
      'src/components/AlbumsView.jsx',
      'src/components/Cover.jsx',
      'src/components/Equalizer.jsx',
      'src/components/Home.jsx',
      'src/components/IconButton.jsx',
      'src/components/Icons.jsx',
      'src/components/Lyrics.jsx',
      'src/components/Pagination.jsx',
      'src/components/PlayerBar.jsx',
      'src/components/Playlists.jsx',
      'src/components/ProgressBar.jsx',
      'src/components/Sidebar.jsx',
      'src/components/TrackList.jsx',
    ],
  },
  {
    id: 'clientstyle',
    name: 'Portfolio API',
    technology: 'react-vite',
    previewUrl: '/template-apps/clientstyle/index.html',
    sourceId: 'clientstyle',
    supportedSizes: ['mobile', 'tablet', 'desktop'],
    entryComponent: 'ClientStyleApp',
    exportFiles: [
      'index.html',
      'package.json',
      'vite.config.js',
      'README.md',
      'src/main.jsx',
      'src/App.jsx',
      'src/styles.css',
      'src/data/portfolio.js',
      'src/utils/api.js',
      'src/utils/format.js',
      'src/utils/paginate.js',
      'src/components/RequestPanel.jsx',
      'src/components/ResponsePanel.jsx',
      'src/components/Sidebar.jsx',
      'src/components/TabBar.jsx',
      'src/components/TopBar.jsx',
      'src/components/UrlBar.jsx',
      'src/utils/ParamsTable.jsx',
      'Button.jsx',
      'MethodBadge.jsx',
      'StatusPill.jsx',
      'JsonView.jsx',
      'PreviewCards.jsx',
      'Pagination.jsx',
    ],
  },
]

export function getTemplateRegistryEntry(id: TemplateId) {
  return templateRegistry.find((entry) => entry.id === id)
}
