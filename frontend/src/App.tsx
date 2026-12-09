import { useEffect } from 'react'
import LandingPage from './pages/LandingPage'
import GalleryPage from './pages/GalleryPage'
import EditorPage from './pages/EditorPage'
import DashboardPage from './pages/DashboardPage'
import ThemePage from './pages/ThemePage'
import PublishPage from './pages/PublishPage'
import AdminTemplatesPage from './pages/AdminTemplatesPage'
import PublicPortfolioPage from './pages/PublicPortfolioPage'

export default function App() {
  const path = window.location.pathname.replace(/\/+$/, '') || '/'
  const publicPortfolioMatch = path.match(/^\/p\/([^/]+)$/)
  useEffect(() => {
    if (path.startsWith('/p/')) return
    const titles: Record<string, string> = {
      '/': 'Portfolify — Your Story. Your Code. Your Portfolio.',
      '/templates': 'Template Gallery — Portfolify',
      '/editor': 'Portfolio Editor — Portfolify',
      '/content': 'Content Editor — Portfolify',
      '/theme': 'Theme Customization — Portfolify',
      '/dashboard': 'Dashboard — Portfolify',
      '/publish': 'Publish Portfolio — Portfolify',
      '/admin/templates': 'Template Administration — Portfolify',
    }
    document.title = titles[path] ?? 'Portfolify'
  }, [path])
  if (publicPortfolioMatch) {
    let slug = publicPortfolioMatch[1]
    try {
      slug = decodeURIComponent(slug)
    } catch {
      slug = ''
    }
    return <PublicPortfolioPage slug={slug} />
  }
  if (path === '/templates') return <GalleryPage />
  if (path === '/editor') return <EditorPage />
  if (path === '/content') return <EditorPage mode="Content" />
  if (path === '/dashboard') return <DashboardPage />
  if (path === '/theme') return <ThemePage />
  if (path === '/publish') return <PublishPage />
  if (path === '/admin/templates') return <AdminTemplatesPage />
  return <LandingPage />
}
